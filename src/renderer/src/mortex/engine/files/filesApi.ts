/**
 * Page Fichiers, côté appli : l'index du jeu actif (gardé jusqu'au prochain déploiement), le
 * détail d'un fichier lu dans son en-tête, l'aperçu Quick Look et l'extraction vers un mod
 * « Fichiers extraits » désactivé ou vers un dossier du Mac. Rien n'est écrit dans le jeu.
 */
import { execFile, spawn } from "node:child_process";
import { copyFile, mkdir, mkdtemp, open, readFile, rm, stat, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import * as path from "node:path";

import { VortexGameId } from "@vortex/shared";

import {
  gameDataPath,
  nativePlugins,
  pluginPath,
} from "@/extensions/gamebryo_plugin_management/util/gameSupport";
import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import { getGame } from "@/extensions/gamemode_management/util/getGame";
import { readFromBsa } from "@/extensions/ini_editor/bsaRead";
import { iniFiles } from "@/extensions/ini_prep/gameSupport";
import { addMod } from "@/extensions/mod_management/actions/mods";
import { installPathForGame } from "@/extensions/mod_management/selectors";
import type { IMod } from "@/extensions/mod_management/types/IMod";
import { getManifest } from "@/extensions/mod_management/util/activationStore";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { activeGameId } from "@/util/selectors";

import { SAVE_SCRIPT_GAMES } from "../saves/saveIndex";
import { modLabel } from "../useHomeData";
import {
  activePlugins,
  buildFileIndex,
  type IFileEntry,
  type IFileIndex,
  type IFileSource,
  loadedArchives,
} from "./fileIndex";

export const FILES_GAMES = SAVE_SCRIPT_GAMES;
export const EXTRACTED_MOD_ID = "mortex-fichiers-extraits";

interface IFilesContext {
  gameId: VortexGameId;
  gamePath: string;
  dataPath: string;
}

export function filesContext(api: IExtensionApi): IFilesContext | undefined {
  const state: IState = api.getState();
  const gameId = activeGameId(state);
  if (gameId === undefined || !FILES_GAMES.has(gameId)) return undefined;
  const gamePath = discoveryByGame(state, gameId)?.path;
  if (gamePath === undefined) return undefined;
  let dataPath = path.join(gamePath, "Data");
  try {
    dataPath = gameDataPath(gameId);
  } catch {
    // chemin par défaut
  }
  return { gameId: VortexGameId(gameId), gamePath, dataPath };
}

// ---- index, gardé jusqu'au prochain déploiement

let cache: { key: string; index: Promise<IFileIndex> } | undefined;

export function invalidateFileIndex(): void {
  cache = undefined;
}

async function collect(api: IExtensionApi, ctx: IFilesContext) {
  const state: IState = api.getState();
  const game = getGame(ctx.gameId);
  const deployed = new Map<string, string>();
  const archiveOwner = new Map<string, string>();
  const dataLower = ctx.dataPath.toLowerCase();
  for (const typeId of ["", ...(game?.modTypes ?? []).map((m) => m.typeId)]) {
    const manifest = await getManifest(api, typeId, ctx.gameId).catch(() => undefined);
    if (manifest === undefined) continue;
    const target =
      manifest.targetPath ??
      (typeId === ""
        ? ctx.dataPath
        : game?.modTypes?.find((m) => m.typeId === typeId)?.getPath(game));
    if (target === undefined) continue;
    for (const f of manifest.files) {
      const abs = path.join(target, f.relPath).toLowerCase();
      deployed.set(abs, f.source);
      const rel = abs.startsWith(`${dataLower}/`) ? abs.slice(dataLower.length + 1) : undefined;
      if (rel !== undefined && !rel.includes("/") && rel.endsWith(".bsa")) {
        archiveOwner.set(rel, f.source);
      }
    }
  }
  // perdants des conflits entre fichiers libres
  const looseOwners = new Map<string, Set<string>>();
  const conflicts = ((state.session as any).dependencies?.conflicts ?? {}) as Record<
    string,
    Array<{ otherMod?: { id: string }; files: string[] }>
  >;
  for (const [modId, list] of Object.entries(conflicts)) {
    for (const c of list ?? []) {
      for (const file of c.files ?? []) {
        const key = file.replace(/\\/g, "/").toLowerCase();
        let set = looseOwners.get(key);
        if (set === undefined) looseOwners.set(key, (set = new Set()));
        set.add(modId);
        if (c.otherMod?.id !== undefined) set.add(c.otherMod.id);
      }
    }
  }
  const discovery = discoveryByGame(state, ctx.gameId);
  let inis: string[];
  try {
    inis = discovery !== undefined ? iniFiles(ctx.gameId, discovery) : [];
  } catch {
    inis = [];
  }
  const ordered = [path.join(ctx.gamePath, "Skyrim_Default.ini"), ...inis];
  let natives: string[] = [];
  let pluginsTxt = "";
  try {
    natives = nativePlugins(ctx.gameId);
    pluginsTxt = path.join(pluginPath(ctx.gameId), "plugins.txt");
  } catch {
    // jeu sans plugins à la Bethesda
  }
  const plugins = await activePlugins(pluginsTxt, natives, path.join(ctx.gamePath, "Skyrim.ccc"));
  const archives = await loadedArchives(ctx.dataPath, ordered, plugins);
  return { dataPath: ctx.dataPath, deployed, looseOwners, archives, archiveOwner };
}

export function fileIndex(api: IExtensionApi): Promise<IFileIndex> | undefined {
  const ctx = filesContext(api);
  if (ctx === undefined) return undefined;
  const key = `${ctx.gameId}|${ctx.dataPath}`;
  if (cache?.key !== key) {
    const index = collect(api, ctx).then(buildFileIndex);
    cache = { key, index };
    index.catch(() => {
      if (cache?.index === index) cache = undefined;
    });
  }
  return cache.index;
}

// ---- libellés

const BASE_ARCHIVE =
  /^(skyrim - |update|dawnguard|hearthfires|dragonborn|_resourcepack|cc[a-z]{3}sse\d{3})/i;

/** qui fournit : le nom du mod, ou le jeu de base, ou le dossier du jeu */
export function sourceLabel(
  api: IExtensionApi,
  s: IFileSource,
  t: (key: string) => string,
): string {
  if (s.modId !== undefined) {
    const state: IState = api.getState();
    const gameId = activeGameId(state);
    const mod = gameId !== undefined ? state.persistent.mods[gameId]?.[s.modId] : undefined;
    return mod !== undefined ? modLabel(mod) : s.modId;
  }
  if (s.kind === "bsa" && s.archive !== undefined && BASE_ARCHIVE.test(s.archive)) {
    return t("Skyrim (base game)");
  }
  return t("Game folder");
}

// ---- détail d'un fichier

export interface IFileDetail {
  size?: number;
  format?: string;
  detail?: string;
  /** nombre de blocs d'un NIF */
  blocks?: number;
}

const DXGI: Record<number, string> = {
  28: "RGBA8",
  71: "BC1",
  72: "BC1",
  74: "BC2",
  75: "BC2",
  77: "BC3",
  78: "BC3",
  80: "BC4",
  81: "BC4",
  83: "BC5",
  84: "BC5",
  87: "BGRA8",
  95: "BC6H",
  96: "BC6H",
  98: "BC7",
  99: "BC7",
};
const FOURCC: Record<string, string> = {
  DXT1: "BC1",
  DXT3: "BC2",
  DXT5: "BC3",
  ATI1: "BC4",
  BC4U: "BC4",
  ATI2: "BC5",
  BC5U: "BC5",
};

/** format lu dans l'en-tête : DDS (compression, taille, mipmaps) ou NIF (version, blocs) */
export function parseHeader(name: string, head: Buffer): Omit<IFileDetail, "size"> {
  const ext = path.extname(name).toLowerCase();
  if (ext === ".dds" && head.length >= 128 && head.toString("latin1", 0, 4) === "DDS ") {
    const height = head.readUInt32LE(12);
    const width = head.readUInt32LE(16);
    const mips = Math.max(1, head.readUInt32LE(28));
    const fourCC = head.toString("latin1", 84, 88);
    const kind =
      fourCC === "DX10" && head.length >= 132
        ? (DXGI[head.readUInt32LE(128)] ?? `DXGI ${head.readUInt32LE(128)}`)
        : (FOURCC[fourCC] ?? (head.readUInt32LE(80) & 0x4 ? fourCC : "RGB"));
    return { format: `DDS · ${kind}`, detail: `${width} × ${height} · ${mips} mipmaps` };
  }
  if (ext === ".nif") {
    const nl = head.indexOf(0x0a);
    const line = nl > 0 ? head.toString("latin1", 0, nl) : "";
    const version = /Version ([\d.]+)/.exec(line)?.[1];
    if (version !== undefined && head.length >= nl + 14) {
      const blocks = head.readUInt32LE(nl + 1 + 4 + 1 + 4);
      return { format: `NIF · ${version}`, blocks };
    }
    return { format: "NIF" };
  }
  return { format: ext === "" ? undefined : ext.slice(1).toUpperCase() };
}

/** contenu du fichier gagnant (libre ou lu dans son archive) */
async function readWinner(ctx: IFilesContext, f: IFileEntry, limit?: number): Promise<Buffer> {
  const s = f.sources[0];
  if (s?.kind === "bsa" && s.archive !== undefined) {
    const data = await readFromBsa(path.join(ctx.dataPath, s.archive), f.key);
    if (data === undefined) throw new Error(`${f.path} introuvable dans ${s.archive}`);
    return limit !== undefined ? data.subarray(0, limit) : data;
  }
  const file = path.join(ctx.dataPath, f.path);
  if (limit === undefined) return readFile(file);
  const handle = await open(file, "r");
  try {
    const buf = Buffer.alloc(limit);
    const { bytesRead } = await handle.read(buf, 0, limit, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

export async function fileDetail(api: IExtensionApi, f: IFileEntry): Promise<IFileDetail> {
  const ctx = filesContext(api);
  if (ctx === undefined) return {};
  const s = f.sources[0];
  const size =
    s?.kind === "bsa"
      ? s.size
      : await stat(path.join(ctx.dataPath, f.path)).then(
          (st) => st.size,
          () => undefined,
        );
  // une archive compressée doit être décompressée : seulement pour les petits fichiers
  const canRead = s?.kind === "loose" || (size ?? 0) < 64 * 1024 * 1024;
  const head = canRead ? await readWinner(ctx, f, 4096).catch(() => undefined) : undefined;
  return { size, ...(head !== undefined ? parseHeader(f.path, head) : {}) };
}

// ---- aperçu et extraction

const run = (cmd: string, args: string[]) =>
  new Promise<boolean>((resolve) => execFile(cmd, args, (err) => resolve(!err)));

/** aperçu Quick Look ; le fichier temporaire est effacé à la fermeture */
export async function previewFile(api: IExtensionApi, f: IFileEntry): Promise<void> {
  const ctx = filesContext(api);
  if (ctx === undefined) return;
  const dir = await mkdtemp(path.join(tmpdir(), "mortex-apercu-"));
  const name = path.basename(f.path);
  const file = path.join(dir, name);
  await writeFile(file, await readWinner(ctx, f));
  let shown = file;
  if (name.toLowerCase().endsWith(".dds")) {
    const png = path.join(dir, `${name.slice(0, -4)}.png`);
    if (await run("/usr/bin/sips", ["-s", "format", "png", file, "--out", png])) shown = png;
  }
  const ql = spawn("/usr/bin/qlmanage", ["-p", shown], { stdio: "ignore" });
  ql.on("exit", () => void rm(dir, { recursive: true, force: true }));
  ql.on("error", () => void rm(dir, { recursive: true, force: true }));
}

export type ExtractTarget = "mod" | "folder";

export interface IExtractResult {
  target: ExtractTarget;
  /** dossier où le fichier a été écrit */
  where: string;
  png?: string;
  createdMod: boolean;
}

/**
 * Extrait le fichier gagnant en gardant son chemin sous Data : dans le mod « Fichiers extraits »
 * (créé désactivé s'il n'existe pas) ou dans Téléchargements/mORTEX - fichiers extraits.
 */
export async function extractFile(
  api: IExtensionApi,
  f: IFileEntry,
  target: ExtractTarget,
  withPng: boolean,
): Promise<IExtractResult> {
  const ctx = filesContext(api);
  if (ctx === undefined) throw new Error("aucun jeu pris en charge");
  const state: IState = api.getState();
  let root: string;
  let createdMod = false;
  if (target === "mod") {
    const staging = installPathForGame(state, ctx.gameId);
    if (staging === undefined) throw new Error("dossier des mods introuvable");
    root = path.join(staging, EXTRACTED_MOD_ID);
    createdMod = state.persistent.mods[ctx.gameId]?.[EXTRACTED_MOD_ID] === undefined;
  } else {
    root = path.join(homedir(), "Downloads", "mORTEX - fichiers extraits");
  }
  const dest = path.resolve(root, f.path);
  if (!dest.startsWith(path.resolve(root) + path.sep)) {
    throw new Error(`chemin refusé : ${f.path}`);
  }
  await mkdir(path.dirname(dest), { recursive: true });
  const s = f.sources[0];
  if (s?.kind === "loose") await copyFile(path.join(ctx.dataPath, f.path), dest);
  else await writeFile(dest, await readWinner(ctx, f));
  let png: string | undefined;
  if (withPng && dest.toLowerCase().endsWith(".dds")) {
    const out = `${dest.slice(0, -4)}.png`;
    if (await run("/usr/bin/sips", ["-s", "format", "png", dest, "--out", out])) png = out;
  }
  if (createdMod) {
    const mod: IMod = {
      id: EXTRACTED_MOD_ID,
      state: "installed",
      type: "",
      installationPath: EXTRACTED_MOD_ID,
      attributes: {
        name: api.translate("Extracted files"),
        logicalFileName: api.translate("Extracted files"),
        installTime: new Date(),
        notes: api.translate("Files extracted by mORTEX from the Files page."),
      },
    } as IMod;
    api.store.dispatch(addMod(ctx.gameId, mod));
  }
  return { target, where: path.dirname(dest), png, createdMod };
}
