/**
 * mORTEX : versions du jeu gardées. Une copie des fichiers du jeu lui-même (exe, DLL de Steam et
 * de Bink, Skyrim.ccc, maîtres et BSA d'origine, SKSE de cette version), jamais de ceux que
 * mORTEX déploie, rangée dans `<bouteille>/mortex-time-machine/<jeu>/versions/<version>-<empreinte>`.
 * Sur APFS, chaque fichier est cloné : rien n'est copié tant que Steam ne le remplace pas.
 *
 * Interface :
 *  - readGameNow(gamePath)                        version, empreinte de l'exe, Steam
 *  - listVersions(root)                           copies gardées, la plus récente d'abord
 *  - keepVersion(root, gamePath, deployed, why)   garde la version en place (une copie par empreinte)
 *  - filesToRestore(root, kept, gamePath)         fichiers qui diffèrent entre le jeu et la copie
 *  - restoreVersion(root, kept, gamePath)         remet ces fichiers et vérifie l'exe
 *  - setSteamAutoUpdate(gamePath, mode)           « AutoUpdateBehavior » du manifeste de Steam
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import {
  copyFile,
  lstat,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import * as path from "node:path";

import { canClone } from "@/util/macos/timeMachine";

import { readPe } from "../skse";

export const GAME_EXE = "SkyrimSE.exe";
const STEAM_APP_ID = "489830";
const STATE_FILE = "state.json";

export interface IKeptFile {
  /** chemin relatif au dossier du jeu, avec des « / » */
  rel: string;
  size: number;
  mtime: number;
}

export interface IKeptVersion {
  id: string;
  /** « 1.6.1170 » */
  version: string;
  /** build Steam au moment de la copie, si le jeu vient de Steam */
  build?: string;
  /** SHA-256 de SkyrimSE.exe */
  exeSha: string;
  /** version de SKSE en place à la copie (« 2.2.6 »), et la version du jeu que vise sa DLL */
  skse?: string;
  skseTarget?: string;
  /** la DLL de SKSE est dans la copie (sinon elle vient d'un mod déployé) */
  skseKept?: boolean;
  files: IKeptFile[];
  created: number;
  reason: "auto" | "manual" | "restore";
  /** dernière partie réussie avec cette version, et leur nombre */
  lastGood?: number;
  plays: number;
  /** la copie est faite de clones APFS */
  cloned: boolean;
}

export type SteamAutoUpdate = "always" | "launch" | "other";

export interface IGameNow {
  version?: string;
  exeSha?: string;
  exeSize?: number;
  exeMtime?: number;
  skse?: string;
  skseTarget?: string;
  /** le jeu est installé par Steam (manifeste trouvé) */
  steam: boolean;
  build?: string;
  autoUpdate?: SteamAutoUpdate;
  manifest?: string;
}

interface IVersionsState {
  /** « Jouer quand même » : on ne redemande pas pour cette empreinte */
  acceptedSha?: string;
}

const exists = (p: string) =>
  stat(p).then(
    () => true,
    () => false,
  );

const cp = (args: string[]) =>
  new Promise<void>((resolve, reject) =>
    execFile("/bin/cp", args, (err, _out, stderr) =>
      err ? reject(new Error(`cp: ${stderr || err.message}`)) : resolve(),
    ),
  );

/** clone un fichier (APFS) ; ailleurs, une vraie copie */
const cloneFile = (src: string, dst: string) =>
  cp(["-cp", src, dst]).catch(() => copyFile(src, dst));

/** SHA-256 d'un fichier, lu en flux */
export function sha256(file: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    createReadStream(file)
      .on("data", (chunk) => hash.update(chunk))
      .on("error", reject)
      .on("end", () => resolve(hash.digest("hex")));
  });
}

const shaCache = new Map<string, { size: number; mtime: number; sha: string }>();

/** empreinte de l'exe, recalculée seulement si sa taille ou sa date change */
async function exeSha(file: string): Promise<{ sha: string; size: number; mtime: number }> {
  const st = await stat(file);
  const hit = shaCache.get(file);
  if (hit !== undefined && hit.size === st.size && hit.mtime === st.mtimeMs) return hit;
  const entry = { size: st.size, mtime: st.mtimeMs, sha: await sha256(file) };
  shaCache.set(file, entry);
  return entry;
}

/** dossier steamapps et manifeste de Skyrim, si le jeu est dans « steamapps/common » */
export function steamManifestPath(gamePath: string): string | undefined {
  const common = path.dirname(gamePath);
  if (path.basename(common).toLowerCase() !== "common") return undefined;
  return path.join(path.dirname(common), `appmanifest_${STEAM_APP_ID}.acf`);
}

const AUTO_UPDATE_RE = /("AutoUpdateBehavior"\s+")(\d+)(")/i;

export function parseManifest(text: string): { build?: string; autoUpdate: SteamAutoUpdate } {
  const build = /"buildid"\s+"(\d+)"/i.exec(text)?.[1];
  const value = AUTO_UPDATE_RE.exec(text)?.[2];
  return {
    build,
    autoUpdate:
      value === "1" ? "launch" : value === "0" || value === undefined ? "always" : "other",
  };
}

/** « skse64_1_6_1170.dll » → « 1.6.1170 » */
async function skseOf(gamePath: string): Promise<{ dll?: string; skse?: string; target?: string }> {
  const names = await readdir(gamePath).catch(() => [] as string[]);
  const dll = names.find((n) => /^skse64_\d+_\d+_\d+\.dll$/i.test(n));
  if (dll === undefined) return {};
  const target = /^skse64_(\d+)_(\d+)_(\d+)\.dll$/i.exec(dll)!.slice(1, 4).join(".");
  const raw = (await readPe(path.join(gamePath, dll)).catch(() => undefined))?.fileVersion;
  // la ressource de version de SKSE s'écrit 0.2.2.6 pour SKSE 2.2.6
  const parts = raw !== undefined && raw[0] === 0 ? raw.slice(1) : raw;
  return { dll, skse: parts?.slice(0, 3).join("."), target };
}

export async function readGameNow(gamePath: string): Promise<IGameNow> {
  const exe = path.join(gamePath, GAME_EXE);
  const pe = await readPe(exe).catch(() => undefined);
  const hash = await exeSha(exe).catch(() => undefined);
  const skse = await skseOf(gamePath);
  const manifest = steamManifestPath(gamePath);
  const text =
    manifest !== undefined ? await readFile(manifest, "utf8").catch(() => undefined) : undefined;
  const steamInfo = text !== undefined ? parseManifest(text) : undefined;
  return {
    version: pe?.fileVersion?.slice(0, 3).join("."),
    exeSha: hash?.sha,
    exeSize: hash?.size,
    exeMtime: hash?.mtime,
    skse: skse.skse,
    skseTarget: skse.target,
    steam: text !== undefined,
    build: steamInfo?.build,
    autoUpdate: steamInfo?.autoUpdate,
    manifest: text !== undefined ? manifest : undefined,
  };
}

const MASTER_BASES = new Set([
  "skyrim",
  "update",
  "dawnguard",
  "hearthfires",
  "dragonborn",
  "_resourcepack",
]);

/** contenu du Creation Club listé par Skyrim.ccc (minuscules, sans extension) */
async function cccBases(gamePath: string): Promise<Set<string>> {
  const text = await readFile(path.join(gamePath, "Skyrim.ccc"), "utf8").catch(() => "");
  return new Set(
    text
      .split(/\r?\n/)
      .map((l) => l.trim().toLowerCase())
      .filter((l) => l !== "")
      .map((l) => l.replace(/\.(esm|esl|esp)$/, "")),
  );
}

/** à la racine, les fichiers du jeu lui-même : pas une d3d11.dll posée par l'Atelier DXMT */
const ROOT_FILE =
  /^(skyrimse\.exe|skyrimselauncher\.exe|steam_api64\.dll|bink2w64\.dll|skse64_[\w.]+\.(dll|exe))$/i;
const ROOT_EXTRA = new Set(["skyrim.ccc", "installscript.vdf"]);

/**
 * Les fichiers du jeu à garder : à la racine les exe, DLL, Skyrim.ccc et installscript.vdf ;
 * dans Data les maîtres et BSA d'origine et ceux du Creation Club. Ni liens, ni fichiers
 * déployés par mORTEX (`deployed`, chemins absolus en minuscules). Sans clones APFS, seuls
 * l'exe et les DLL de la racine sont gardés.
 */
export async function gameFiles(
  gamePath: string,
  deployed: Set<string>,
  rootOnly = false,
): Promise<IKeptFile[]> {
  const out: IKeptFile[] = [];
  const take = async (abs: string, rel: string) => {
    if (deployed.has(abs.toLowerCase())) return;
    const st = await lstat(abs).catch(() => undefined);
    if (st === undefined || !st.isFile()) return;
    out.push({ rel, size: st.size, mtime: st.mtimeMs });
  };
  for (const name of await readdir(gamePath).catch(() => [] as string[])) {
    if (ROOT_FILE.test(name) || (!rootOnly && ROOT_EXTRA.has(name.toLowerCase()))) {
      await take(path.join(gamePath, name), name);
    }
  }
  if (rootOnly) return out;
  const ccc = await cccBases(gamePath);
  const data = path.join(gamePath, "Data");
  for (const name of await readdir(data).catch(() => [] as string[])) {
    const m = /^(.*)\.(esm|esl|esp|bsa)$/i.exec(name);
    if (m === null) continue;
    const base = m[1].toLowerCase().replace(/ - (textures|animations)$/, "");
    if (MASTER_BASES.has(base) || base.startsWith("skyrim - ") || ccc.has(base)) {
      await take(path.join(data, name), `Data/${name}`);
    }
  }
  return out;
}

const versionsDir = (root: string) => path.join(root, "versions");

export async function listVersions(root: string): Promise<IKeptVersion[]> {
  const dir = versionsDir(root);
  const entries = await readdir(dir).catch(() => [] as string[]);
  const list = await Promise.all(
    entries
      .filter((e) => !e.startsWith(".") && !e.endsWith(".partial"))
      .map((e) =>
        readFile(path.join(dir, e, "version.json"), "utf8")
          .then((text) => JSON.parse(text) as IKeptVersion)
          .catch(() => undefined),
      ),
  );
  return list
    .filter((v): v is IKeptVersion => v !== undefined)
    .sort((a, b) => (b.lastGood ?? b.created) - (a.lastGood ?? a.created));
}

async function writeVersion(root: string, v: IKeptVersion): Promise<void> {
  await writeFile(path.join(versionsDir(root), v.id, "version.json"), JSON.stringify(v, null, 1));
}

export async function readVersionsState(root: string): Promise<IVersionsState> {
  return readFile(path.join(versionsDir(root), STATE_FILE), "utf8")
    .then((text) => JSON.parse(text) as IVersionsState)
    .catch(() => ({}));
}

export async function writeVersionsState(root: string, patch: IVersionsState): Promise<void> {
  const next = { ...(await readVersionsState(root)), ...patch };
  await mkdir(versionsDir(root), { recursive: true });
  await writeFile(path.join(versionsDir(root), STATE_FILE), JSON.stringify(next));
}

/**
 * Garde la version en place. S'il existe déjà une copie de cet exe, on note seulement la
 * partie réussie (raison « auto ») ; sinon les fichiers sont clonés dans un dossier `.partial`,
 * renommé une fois complet.
 */
export async function keepVersion(
  root: string,
  gamePath: string,
  deployed: Set<string>,
  reason: IKeptVersion["reason"],
  now = Date.now(),
): Promise<{ version: IKeptVersion; created: boolean } | undefined> {
  const game = await readGameNow(gamePath);
  if (game.version === undefined || game.exeSha === undefined) return undefined;
  const known = (await listVersions(root)).find((v) => v.exeSha === game.exeSha);
  if (known !== undefined) {
    if (reason === "auto") {
      known.lastGood = now;
      known.plays += 1;
      await writeVersion(root, known);
    }
    return { version: known, created: false };
  }
  await mkdir(versionsDir(root), { recursive: true });
  const cloned = await canClone([gamePath, versionsDir(root)]);
  const files = await gameFiles(gamePath, deployed, !cloned);
  const id = `${game.version}-${game.exeSha.slice(0, 8)}`;
  const dir = path.join(versionsDir(root), id);
  const partial = `${dir}.partial`;
  await rm(partial, { recursive: true, force: true });
  for (const f of files) {
    const dst = path.join(partial, "files", f.rel);
    await mkdir(path.dirname(dst), { recursive: true });
    await cloneFile(path.join(gamePath, f.rel), dst);
  }
  const version: IKeptVersion = {
    id,
    version: game.version,
    build: game.build,
    exeSha: game.exeSha,
    skse: game.skse,
    skseTarget: game.skseTarget,
    skseKept: files.some((f) => /^skse64_\d+_\d+_\d+\.dll$/i.test(f.rel)),
    files,
    created: now,
    reason,
    lastGood: reason === "auto" ? now : undefined,
    plays: reason === "auto" ? 1 : 0,
    cloned,
  };
  await writeFile(path.join(partial, "version.json"), JSON.stringify(version, null, 1));
  await rename(partial, dir);
  return { version, created: true };
}

export interface IRestoreFile {
  rel: string;
  size: number;
}

/** fichiers de la copie qui diffèrent de ceux du jeu (taille, puis empreinte si la date change) */
export async function filesToRestore(
  root: string,
  kept: IKeptVersion,
  gamePath: string,
): Promise<IRestoreFile[]> {
  const dir = path.join(versionsDir(root), kept.id, "files");
  const out: IRestoreFile[] = [];
  for (const f of kept.files) {
    const cur = await stat(path.join(gamePath, f.rel)).catch(() => undefined);
    const differs =
      cur === undefined ||
      cur.size !== f.size ||
      (cur.mtimeMs !== f.mtime &&
        (await sha256(path.join(gamePath, f.rel))) !== (await sha256(path.join(dir, f.rel))));
    if (differs) out.push({ rel: f.rel, size: f.size });
  }
  return out;
}

/**
 * Place que prend la copie : sur APFS, un clone ne garde en propre que les fichiers que le jeu
 * n'a plus à l'identique ; sans clones, la copie entière.
 */
export async function privateBytes(kept: IKeptVersion, gamePath: string): Promise<number> {
  let total = 0;
  for (const f of kept.files) {
    if (!kept.cloned) {
      total += f.size;
      continue;
    }
    const cur = await stat(path.join(gamePath, f.rel)).catch(() => undefined);
    if (cur === undefined || cur.size !== f.size || cur.mtimeMs !== f.mtime) total += f.size;
  }
  return total;
}

/**
 * Remet les fichiers qui diffèrent. Ceux du jeu partent d'abord dans `versions/.trash`, et y
 * reviennent si une copie échoue ou si l'empreinte de l'exe ne correspond pas à la fin.
 */
export async function restoreVersion(
  root: string,
  kept: IKeptVersion,
  gamePath: string,
): Promise<IRestoreFile[]> {
  const files = await filesToRestore(root, kept, gamePath);
  const src = path.join(versionsDir(root), kept.id, "files");
  const trash = path.join(versionsDir(root), ".trash", `restore-${Date.now()}`);
  const moved: string[] = [];
  const placed: string[] = [];
  try {
    for (const f of files) {
      const target = path.join(gamePath, f.rel);
      if (await exists(target)) {
        await mkdir(path.dirname(path.join(trash, f.rel)), { recursive: true });
        await rename(target, path.join(trash, f.rel));
        moved.push(f.rel);
      }
      await mkdir(path.dirname(target), { recursive: true });
      await cloneFile(path.join(src, f.rel), target);
      placed.push(f.rel);
    }
    shaCache.delete(path.join(gamePath, GAME_EXE));
    const now = await exeSha(path.join(gamePath, GAME_EXE));
    if (now.sha !== kept.exeSha) throw new Error("l'empreinte de l'exe remis ne correspond pas");
  } catch (err) {
    for (const rel of placed) await rm(path.join(gamePath, rel), { force: true });
    for (const rel of moved) await rename(path.join(trash, rel), path.join(gamePath, rel));
    shaCache.delete(path.join(gamePath, GAME_EXE));
    await rm(trash, { recursive: true, force: true });
    throw err;
  }
  await rm(trash, { recursive: true, force: true });
  return files;
}

export async function deleteVersion(root: string, id: string): Promise<void> {
  const trash = path.join(versionsDir(root), ".trash", `${id}-${Date.now()}`);
  await mkdir(path.dirname(trash), { recursive: true });
  await rename(path.join(versionsDir(root), id), trash);
  await rm(trash, { recursive: true, force: true });
}

/**
 * Écrit « AutoUpdateBehavior » dans le manifeste de Steam (« 1 » : au lancement seulement), en
 * gardant une copie `.mortex_backup` de l'original. Le reste du fichier ne bouge pas. Steam doit
 * être fermé : il réécrit ce fichier en quittant.
 */
export async function setSteamAutoUpdate(
  manifest: string,
  mode: "always" | "launch",
): Promise<void> {
  const text = await readFile(manifest, "utf8");
  const value = mode === "launch" ? "1" : "0";
  let next: string;
  if (AUTO_UPDATE_RE.test(text)) {
    next = text.replace(AUTO_UPDATE_RE, `$1${value}$3`);
  } else {
    // juste avant la dernière accolade du bloc AppState
    const at = text.lastIndexOf("}");
    if (at < 0) throw new Error("manifeste de Steam illisible");
    next = `${text.slice(0, at)}\t"AutoUpdateBehavior"\t\t"${value}"\n${text.slice(at)}`;
  }
  if (next === text) return;
  const backup = `${manifest}.mortex_backup`;
  if (!(await exists(backup))) await copyFile(manifest, backup);
  await writeFile(manifest, next);
}
