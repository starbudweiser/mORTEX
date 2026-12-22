/**
 * pex (cecell, https://github.com/cecell/skqe-papyrus-tools, GPL-3.0) : outil facultatif qui lit
 * les scripts Papyrus compilés. mORTEX le télécharge sur demande depuis les releases GitHub, vérifie
 * son empreinte, puis le lance comme un programme à part, en lecture seule : les scripts du jeu ne
 * sont jamais modifiés.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync } from "node:fs";
import { chmod, mkdir, readdir, readFile, rm, stat } from "node:fs/promises";
import https from "node:https";
import path from "node:path";

import getVortexPath from "@/util/getVortexPath";

export const PEX_VERSION = "0.99";
export const PEX_REPO = "https://github.com/cecell/skqe-papyrus-tools";
const ZIP = `pex-${PEX_VERSION}-macos-arm64.zip`;
const RELEASE = `${PEX_REPO}/releases/download/v${PEX_VERSION}`;
/** empreinte du zip 0.99, relevée le 22/12/2026 et identique à SHA256SUMS.txt de la release */
const ZIP_SHA256 = "1554216308e3631ec47f78e1440a373c556a860c5c112cd3c4239edc4cf2626c";
export const PEX_SIZE_MB = 2.6;

export const pexRoot = (): string => path.join(getVortexPath("userData"), "tools", "pex");
const pexDir = () => path.join(pexRoot(), PEX_VERSION);
export const pexBinary = (): string => path.join(pexDir(), `pex-${PEX_VERSION}-macos-arm64`, "pex");

export function pexInstalled(): boolean {
  return existsSync(pexBinary());
}

function download(url: string, dest: string, hops = 5): Promise<void> {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { "User-Agent": "mORTEX" } }, (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location !== undefined && hops > 0) {
          res.resume();
          download(new URL(res.headers.location, url).toString(), dest, hops - 1).then(
            resolve,
            reject,
          );
          return;
        }
        if (status !== 200) {
          res.resume();
          reject(new Error(`HTTP ${status} for ${url}`));
          return;
        }
        const out = createWriteStream(dest);
        res.pipe(out);
        out.on("finish", () => out.close(() => resolve()));
        out.on("error", reject);
        res.on("error", reject);
      })
      .on("error", reject);
  });
}

function sha256File(file: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    createReadStream(file)
      .on("data", (chunk) => hash.update(chunk))
      .on("end", () => resolve(hash.digest("hex")))
      .on("error", reject);
  });
}

function runFull(
  file: string,
  args: string[],
  timeout = 120_000,
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) =>
    execFile(
      file,
      args,
      { timeout, maxBuffer: 256 * 1024 * 1024, encoding: "utf8" },
      (err, stdout, stderr) => {
        // pex sort en 1 quand un script a des remarques : seule l'absence de sortie est une erreur
        if (err !== null && stdout === "") reject(new Error(stderr || err.message));
        else resolve({ stdout, stderr });
      },
    ),
  );
}

const run = async (file: string, args: string[], timeout?: number): Promise<string> =>
  (await runFull(file, args, timeout)).stdout;

/** Télécharge pex, vérifie son empreinte (connue et publiée), le décompresse et l'essaie. */
export async function installPex(): Promise<void> {
  const dir = pexDir();
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const zip = path.join(dir, ZIP);
  const sums = path.join(dir, "SHA256SUMS.txt");
  try {
    await download(`${RELEASE}/${ZIP}`, zip);
    await download(`${RELEASE}/SHA256SUMS.txt`, sums);
    const actual = await sha256File(zip);
    const published = (await readFile(sums, "utf8"))
      .split(/\r?\n/)
      .find((line) => line.trim().endsWith(ZIP))
      ?.split(/\s+/)[0];
    if (actual !== ZIP_SHA256 || published !== ZIP_SHA256) {
      throw new Error(`pex: unexpected checksum ${actual}`);
    }
    await run("/usr/bin/ditto", ["-x", "-k", zip, dir]);
    await chmod(pexBinary(), 0o755);
    await run(pexBinary(), ["help"], 20_000);
  } catch (err) {
    await rm(dir, { recursive: true, force: true });
    throw err;
  } finally {
    await rm(zip, { force: true });
  }
}

export async function removePex(): Promise<void> {
  await rm(pexRoot(), { recursive: true, force: true });
}

// ───────── Audit ─────────

export type PexSeverity = "error" | "warning" | "info";

export interface IPexFinding {
  file: string;
  object: string;
  state: string;
  function: string;
  line: number;
  severity: PexSeverity;
  rule: string;
  message: string;
}

/** Une ligne JSON par résultat ; les lignes qui ne sont pas du JSON (résumé) sont ignorées. */
export function parseJsonLines<T>(text: string): T[] {
  const rows: T[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    try {
      rows.push(JSON.parse(trimmed) as T);
    } catch {
      // ligne coupée : ignorée
    }
  }
  return rows;
}

/** Archive d'un résultat (« Skyrim - Misc.bsa »), ou undefined pour un fichier lâche. */
export function archiveOf(file: string): string | undefined {
  const m = /([^/\\]+\.bsa):/i.exec(file);
  return m?.[1];
}

/** Archives livrées par Bethesda : le jeu, ses DLC, le Creation Club. */
export function isVanillaArchive(name: string): boolean {
  return /^(skyrim - .+|update|dawnguard|hearthfires|dragonborn|_resourcepack|marketplacetextures|cc[a-z0-9-]+)\.bsa$/i.test(
    name,
  );
}

const findingKey = (f: IPexFinding) =>
  `${f.object.toLowerCase()}|${f.function.toLowerCase()}|${f.rule}`;

/**
 * Les résultats qui comptent : erreurs et avertissements des scripts de mods. Les remarques
 * (« info ») sont écartées, comme les défauts déjà présents dans le script de Bethesda que le mod
 * remplace (même objet, même fonction, même règle).
 */
export function modFindings(all: IPexFinding[]): IPexFinding[] {
  const vanilla = new Set<string>();
  for (const f of all) {
    const archive = archiveOf(f.file);
    if (archive !== undefined && isVanillaArchive(archive)) vanilla.add(findingKey(f));
  }
  return all.filter((f) => {
    if (f.severity === "info") return false;
    const archive = archiveOf(f.file);
    if (archive !== undefined && isVanillaArchive(archive)) return false;
    return !vanilla.has(findingKey(f));
  });
}

/** Nombre de scripts relus, d'après le résumé « scripts N (…) » de pex. */
export function scriptCount(summary: string): number | undefined {
  const m = /\bscripts\s+(\d+)/.exec(summary);
  return m === null ? undefined : Number(m[1]);
}

export async function auditData(
  dataDir: string,
): Promise<{ findings: IPexFinding[]; total?: number }> {
  const { stdout, stderr } = await runFull(pexBinary(), [
    "audit",
    dataDir,
    "--resolve",
    dataDir,
    "--json",
    "--all-copies",
  ]);
  return { findings: parseJsonLines<IPexFinding>(stdout), total: scriptCount(stderr) };
}

// ───────── Source ─────────

async function findPsc(dir: string, object: string): Promise<string | undefined> {
  const want = `${object.toLowerCase()}.psc`;
  for (const entry of await readdir(dir, { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && entry.name.toLowerCase() === want) {
      return path.join(entry.parentPath, entry.name);
    }
  }
  return undefined;
}

/**
 * Source reconstruite d'un script, lâche ou dans une archive. Une archive est décompilée en entier
 * une fois (moins d'une seconde pour les 14 000 scripts du jeu), dans un cache propre à sa date.
 */
export async function decompileScript(
  dataDir: string,
  object: string,
  archive?: string,
): Promise<string> {
  const cache = path.join(pexRoot(), "cache");
  if (archive === undefined) {
    const input = path.join(dataDir, "Scripts", `${object}.pex`);
    const out = path.join(cache, "loose", `${object.toLowerCase()}.psc`);
    await mkdir(path.dirname(out), { recursive: true });
    await run(pexBinary(), ["decompile", input, "--out", out, "--resolve", dataDir]);
    return readFile(out, "utf8");
  }
  const bsa = path.join(dataDir, archive);
  const st = await stat(bsa);
  const key = createHash("sha1").update(`${bsa}|${st.size}|${st.mtimeMs}`).digest("hex");
  const dir = path.join(cache, key.slice(0, 16));
  let psc = existsSync(dir) ? await findPsc(dir, object) : undefined;
  if (psc === undefined) {
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    await run(pexBinary(), ["decompile", bsa, "--out", dir, "--resolve", dataDir]);
    psc = await findPsc(dir, object);
  }
  if (psc === undefined) throw new Error(`${object}.psc not found`);
  return readFile(psc, "utf8");
}

/** Lignes (1-based, incluses) d'une fonction ou d'un événement dans une source reconstruite. */
export function functionRange(
  source: string,
  name: string,
): { from: number; to: number } | undefined {
  if (name === "") return undefined;
  const lines = source.split(/\r?\n/);
  const start = new RegExp(`^\\s*(?:\\w+(?:\\[\\])?\\s+)?(function|event)\\s+${name}\\s*\\(`, "i");
  const from = lines.findIndex((l) => start.test(l));
  if (from < 0) return undefined;
  const isEvent = /\bevent\b/i.test(lines[from]!);
  const endRe = isEvent ? /^\s*endevent\b/i : /^\s*endfunction\b/i;
  if (/\bnative\b/i.test(lines[from]!)) return { from: from + 1, to: from + 1 };
  for (let i = from + 1; i < lines.length; i++) {
    if (endRe.test(lines[i]!)) return { from: from + 1, to: i + 1 };
  }
  return { from: from + 1, to: from + 1 };
}

// ───────── Deux versions d'un script ─────────

export interface IPexChange {
  object: string;
  function: string;
  kind: string;
  line: number;
  message: string;
}

export interface IPexDiff {
  status: string;
  changes: IPexChange[];
}

export async function diffScripts(oldFile: string, newFile: string): Promise<IPexDiff> {
  const out = await run(pexBinary(), ["diff", oldFile, newFile, "--json"]);
  const row = parseJsonLines<IPexDiff>(out)[0];
  return row ?? { status: "unreadable", changes: [] };
}

/** Source reconstruite d'un script lâche donné par son chemin (copie d'un mod, par exemple). */
export async function decompileFile(file: string, dataDir: string): Promise<string> {
  const key = createHash("sha1").update(file).digest("hex").slice(0, 16);
  const out = path.join(pexRoot(), "cache", "files", `${key}.psc`);
  await mkdir(path.dirname(out), { recursive: true });
  await run(pexBinary(), ["decompile", file, "--out", out, "--resolve", dataDir]);
  return readFile(out, "utf8");
}

export interface IDiffLine {
  n: number;
  text: string;
  changed: boolean;
}

/**
 * Lignes de deux versions d'une même fonction, marquées quand elles n'ont pas d'équivalent dans
 * l'autre version (plus longue sous-suite commune). `from` et `to` sont 1-based et inclus.
 */
export function lineDiff(
  oldLines: string[],
  oldFrom: number,
  newLines: string[],
  newFrom: number,
): { old: IDiffLine[]; new: IDiffLine[] } {
  const a = oldLines.map((l) => l.trim());
  const b = newLines.map((l) => l.trim());
  const dp = Array.from({ length: a.length + 1 }, () =>
    Array.from<number>({ length: b.length + 1 }).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
    }
  }
  const keepA = new Set<number>();
  const keepB = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      keepA.add(i++);
      keepB.add(j++);
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
    else j++;
  }
  return {
    old: oldLines.map((text, i) => ({ n: oldFrom + i, text, changed: !keepA.has(i) })),
    new: newLines.map((text, j) => ({ n: newFrom + j, text, changed: !keepB.has(j) })),
  };
}
