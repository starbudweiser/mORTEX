/**
 * mORTEX : index de la partie. Pour chaque sauvegarde de Skyrim SE listée par l'extension des
 * sauvegardes : ses plugins, ses scripts qui ont des instances, ceux dont aucun `.pex` n'est
 * dans le jeu (scripts orphelins) et ceux de ses plugins qui manquent. Le tout est lu en
 * arrière-plan, une sauvegarde après l'autre, et gardé en mémoire par fichier (taille et date) :
 * rien n'est jamais écrit dans une sauvegarde.
 *
 * La « partie en cours » est le personnage de la sauvegarde la plus récente ; un mod est
 * « utilisé par la partie » si l'un de ses plugins figure dans les sauvegardes de ce personnage
 * ou si l'un de ses scripts y a des instances.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import { listBsa } from "@/extensions/ini_editor/bsaRead";
import { installPathForGame } from "@/extensions/mod_management/selectors";
import type { IMod } from "@/extensions/mod_management/types/IMod";
import { previousSnapshots, timeMachineContext } from "@/extensions/time_machine/timeMachineApi";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import type { ISnapshot } from "@/util/macos/timeMachine";
import { activeGameId, activeProfile } from "@/util/selectors";

import { modLabel } from "../useHomeData";
import { findModProvider, type IModProvider } from "../useModProvider";
import { type ISaveContents, readSaveContents } from "./essContents";

/** jeux dont on sait lire les scripts des sauvegardes */
export const SAVE_SCRIPT_GAMES = new Set(["skyrimse"]);

/** sauvegarde telle que l'extension la range dans `session.saves.saves` */
export interface ISaveEntry {
  id: string;
  filePath: string;
  fileSize: number;
  attributes: { [id: string]: any };
}

export interface IOrphan {
  name: string;
  instances: number;
}

/** d'où viennent des scripts orphelins */
export type IOrphanSource =
  | { kind: "disabled"; modId: string; label: string }
  | {
      kind: "removed";
      modId: string;
      label: string;
      snapshot: ISnapshot;
      /** date du dernier point Time Machine qui avait encore le mod */
      lastSeen: number;
    };

export interface IOrphanGroup {
  source?: IOrphanSource;
  scripts: string[];
  instances: number;
}

export interface IMissingPlugin {
  name: string;
  provider?: IModProvider;
}

export interface ISaveReport {
  id: string;
  character: string;
  created: number;
  /** undefined : sauvegarde illisible ou d'un format non géré */
  contents?: ISaveContents;
  pluginCount: number;
  scriptCount: number;
  missing: IMissingPlugin[];
  orphans: IOrphan[];
  orphanInstances: number;
  /** regroupés par mod d'origine, le plus lourd d'abord */
  groups: IOrphanGroup[];
  cosave: boolean;
}

export interface ILoneCosave {
  file: string;
  size: number;
}

export interface ISaveIndex {
  reading: boolean;
  done: number;
  total: number;
  /** par id de sauvegarde (nom du fichier) */
  reports: Record<string, ISaveReport>;
  /** personnage de la sauvegarde la plus récente */
  current?: string;
  lonely: ILoneCosave[];
}

const EMPTY: ISaveIndex = { reading: false, done: 0, total: 0, reports: {}, lonely: [] };

type Listener = (index: ISaveIndex) => void;
const listeners = new Set<Listener>();
let index: ISaveIndex = EMPTY;
const publish = (next: ISaveIndex) => {
  index = next;
  listeners.forEach((l) => l(index));
};

export function subscribeSaveIndex(listener: Listener): () => void {
  listeners.add(listener);
  listener(index);
  return () => {
    listeners.delete(listener);
  };
}

export const saveIndexNow = (): ISaveIndex => index;

/** contenu lu, par chemin, tant que taille et date ne changent pas */
const contentCache = new Map<string, { key: string; contents?: ISaveContents }>();

const created = (save: ISaveEntry): number => {
  const time = new Date(save.attributes.creationtime).getTime();
  return Number.isNaN(time) ? 0 : time;
};

const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

async function contentsOf(save: ISaveEntry): Promise<ISaveContents | undefined> {
  let key: string;
  try {
    const info = await stat(save.filePath);
    key = `${info.size}:${info.mtimeMs}`;
  } catch {
    return undefined;
  }
  const cached = contentCache.get(save.filePath);
  if (cached?.key === key) return cached.contents;
  let contents: ISaveContents | undefined;
  try {
    contents = readSaveContents(await readFile(save.filePath));
  } catch {
    contents = undefined;
  }
  contentCache.set(save.filePath, { key, contents });
  return contents;
}

/** scripts présents dans le jeu : `Data/Scripts/*.pex` et ceux des archives de Data */
let knownCache: { key: string; names: Set<string> } | undefined;
async function knownScripts(dataDir: string): Promise<Set<string> | undefined> {
  let entries: string[];
  try {
    entries = await readdir(dataDir);
  } catch {
    return undefined;
  }
  const scriptsDir = entries.find((n) => n.toLowerCase() === "scripts");
  const archives = entries.filter((n) => n.toLowerCase().endsWith(".bsa"));
  const stamps = await Promise.all(
    [dataDir, ...(scriptsDir ? [path.join(dataDir, scriptsDir)] : [])].map((p) =>
      stat(p).then(
        (s) => s.mtimeMs,
        () => 0,
      ),
    ),
  );
  const key = `${dataDir}|${stamps.join(",")}|${archives.join("|")}`;
  if (knownCache?.key === key) return knownCache.names;
  const names = new Set<string>();
  if (scriptsDir !== undefined) {
    for (const f of await readdir(path.join(dataDir, scriptsDir)).catch(() => [] as string[])) {
      if (f.toLowerCase().endsWith(".pex")) names.add(f.slice(0, -4).toLowerCase());
    }
  }
  for (const archive of archives) {
    const inner = await listBsa(path.join(dataDir, archive)).catch(() => [] as string[]);
    for (const name of inner) {
      if (name.startsWith("scripts\\") && name.endsWith(".pex") && !name.includes("\\", 8)) {
        names.add(name.slice(8, -4));
      }
    }
  }
  knownCache = { key, names };
  return names;
}

/** noms (minuscules, sans extension) des `.pex` à la racine Scripts d'un dossier de mod */
async function modScripts(root: string): Promise<Set<string>> {
  const out = new Set<string>();
  const entries = await readdir(root).catch(() => [] as string[]);
  const scriptsDir = entries.find((n) => n.toLowerCase() === "scripts");
  if (scriptsDir === undefined) return out;
  for (const f of await readdir(path.join(root, scriptsDir)).catch(() => [] as string[])) {
    if (f.toLowerCase().endsWith(".pex")) out.add(f.slice(0, -4).toLowerCase());
  }
  return out;
}

const PLUGIN_EXT = /\.(esp|esm|esl)$/i;

/** plugins (minuscules) posés à la racine d'un dossier de mod */
async function modPlugins(root: string): Promise<Set<string>> {
  const entries = await readdir(root).catch(() => [] as string[]);
  return new Set(entries.filter((n) => PLUGIN_EXT.test(n)).map((n) => n.toLowerCase()));
}

/** Rattache les scripts orphelins à un mod désactivé ou retiré, sinon « origine inconnue ». */
async function attribute(
  api: IExtensionApi,
  state: IState,
  orphans: IOrphan[],
): Promise<IOrphanGroup[]> {
  const remaining = new Map(orphans.map((o) => [o.name.toLowerCase(), o]));
  const groups: IOrphanGroup[] = [];
  const take = (source: IOrphanSource, names: Set<string>) => {
    const hit = [...remaining.keys()].filter((n) => names.has(n));
    if (hit.length === 0) return;
    const scripts = hit.map((n) => remaining.get(n)!);
    hit.forEach((n) => remaining.delete(n));
    groups.push({
      source,
      scripts: scripts.map((s) => s.name),
      instances: scripts.reduce((sum, s) => sum + s.instances, 0),
    });
  };

  const gameId = activeGameId(state);
  const profile = activeProfile(state);
  const staging = installPathForGame(state, gameId);
  const mods = state.persistent.mods[gameId] ?? {};
  for (const mod of Object.values(mods)) {
    if (remaining.size === 0) break;
    if (mod.installationPath === undefined || profile?.modState?.[mod.id]?.enabled === true)
      continue;
    take(
      { kind: "disabled", modId: mod.id, label: modLabel(mod) },
      await modScripts(path.join(staging, mod.installationPath)),
    );
  }

  const context = timeMachineContext(api);
  if (remaining.size > 0 && context !== undefined) {
    const snapshots = await previousSnapshots(api);
    const seen = new Set<string>();
    for (const snapshot of snapshots) {
      if (remaining.size === 0) break;
      for (const [modId, raw] of Object.entries(snapshot.mods)) {
        if (remaining.size === 0) break;
        if (mods[modId] !== undefined || seen.has(modId)) continue;
        seen.add(modId);
        const mod = raw as IMod;
        if (mod.installationPath === undefined) continue;
        take(
          {
            kind: "removed",
            modId,
            label: modLabel(mod),
            snapshot,
            lastSeen: snapshot.created,
          },
          await modScripts(path.join(context.root, snapshot.id, "staging", mod.installationPath)),
        );
      }
    }
  }

  if (remaining.size > 0) {
    const rest = [...remaining.values()];
    groups.push({
      scripts: rest.map((s) => s.name),
      instances: rest.reduce((sum, s) => sum + s.instances, 0),
    });
  }
  return groups.sort((a, b) => b.instances - a.instances);
}

async function loneCosaves(folder: string): Promise<ILoneCosave[]> {
  if (folder === "") return [];
  const files = await readdir(folder).catch(() => [] as string[]);
  const saves = new Set(
    files.filter((f) => f.toLowerCase().endsWith(".ess")).map((f) => f.slice(0, -4).toLowerCase()),
  );
  const out: ILoneCosave[] = [];
  for (const f of files) {
    if (!f.toLowerCase().endsWith(".skse") || saves.has(f.slice(0, -5).toLowerCase())) continue;
    const info = await stat(path.join(folder, f)).catch(() => undefined);
    if (info?.isFile()) out.push({ file: path.join(folder, f), size: info.size });
  }
  return out.sort((a, b) => a.file.localeCompare(b.file));
}

let running: Promise<ISaveIndex> | undefined;
let rerun = false;

/**
 * Relit ce qui a changé et publie l'index au fur et à mesure. Un second appel pendant une
 * lecture la fait reprendre une fois finie, avec l'état du moment.
 */
export function refreshSaveIndex(api: IExtensionApi): Promise<ISaveIndex> {
  if (running !== undefined) {
    rerun = true;
    return running;
  }
  running = build(api).finally(() => {
    running = undefined;
    if (rerun) {
      rerun = false;
      void refreshSaveIndex(api);
    }
  });
  return running;
}

async function build(api: IExtensionApi): Promise<ISaveIndex> {
  const state: IState = api.getState();
  const gameId = activeGameId(state);
  const session = (state.session as any).saves ?? {};
  if (gameId === undefined || !SAVE_SCRIPT_GAMES.has(gameId)) {
    publish(EMPTY);
    return EMPTY;
  }
  const saves = (Object.values(session.saves ?? {}) as ISaveEntry[]).sort(
    (a, b) => created(b) - created(a),
  );
  // `savegamePath` est relatif (celui des INI) : le dossier réel est celui des fichiers lus
  const folder = saves[0] !== undefined ? path.dirname(saves[0].filePath) : "";
  const gamePath = discoveryByGame(state, gameId)?.path;
  const dataDir = gamePath === undefined ? undefined : path.join(gamePath, "Data");
  const known = dataDir === undefined ? undefined : await knownScripts(dataDir);
  let installed: Set<string> | undefined;
  if (dataDir !== undefined) {
    const names = await readdir(dataDir).catch(() => undefined);
    installed =
      names === undefined
        ? undefined
        : new Set(names.filter((n) => PLUGIN_EXT.test(n)).map((n) => n.toLowerCase()));
  }
  const cosaves = new Set(
    (await readdir(folder).catch(() => [] as string[]))
      .filter((f) => f.toLowerCase().endsWith(".skse"))
      .map((f) => f.slice(0, -5).toLowerCase()),
  );

  const reports: Record<string, ISaveReport> = {};
  const current =
    saves[0] !== undefined && saves[0].attributes.corrupted !== true
      ? String(saves[0].attributes.name ?? "")
      : undefined;
  let published = Date.now();
  publish({ ...index, reading: true, done: 0, total: saves.length, current });

  const providers = new Map<string, IModProvider | undefined>();
  for (const [i, save] of saves.entries()) {
    const contents = await contentsOf(save);
    const all = contents === undefined ? [] : [...contents.plugins, ...contents.lightPlugins];
    const missing: IMissingPlugin[] = [];
    if (installed !== undefined) {
      for (const name of all) {
        if (installed.has(name.toLowerCase())) continue;
        const key = name.toLowerCase();
        if (!providers.has(key)) providers.set(key, await findModProvider(state, name));
        missing.push({ name, provider: providers.get(key) });
      }
    }
    const orphans: IOrphan[] =
      contents === undefined || known === undefined
        ? []
        : Object.entries(contents.scripts)
            .filter(([name, n]) => n > 0 && !known.has(name.toLowerCase()))
            .map(([name, instances]) => ({ name, instances }))
            .sort((a, b) => b.instances - a.instances || a.name.localeCompare(b.name));
    reports[save.id] = {
      id: save.id,
      character: String(save.attributes.name ?? ""),
      created: created(save),
      contents,
      pluginCount: all.length,
      scriptCount:
        contents === undefined ? 0 : Object.values(contents.scripts).filter((n) => n > 0).length,
      missing,
      orphans,
      orphanInstances: orphans.reduce((sum, o) => sum + o.instances, 0),
      groups: [],
      cosave: cosaves.has(save.id.replace(/\.ess$/i, "").toLowerCase()),
    };
    if (Date.now() - published > 250 || i === saves.length - 1) {
      published = Date.now();
      publish({
        ...index,
        reading: true,
        done: i + 1,
        total: saves.length,
        reports: { ...reports },
      });
    }
    await yieldToUi();
  }

  // le rattachement ne se fait qu'une fois par ensemble de scripts orphelins
  const byOrphans = new Map<string, IOrphanGroup[]>();
  for (const report of Object.values(reports)) {
    if (report.orphans.length === 0) continue;
    const key = report.orphans.map((o) => o.name.toLowerCase()).join("|");
    if (!byOrphans.has(key)) byOrphans.set(key, await attribute(api, state, report.orphans));
    // les instances du groupe sont celles de cette sauvegarde
    const counts = new Map(report.orphans.map((o) => [o.name, o.instances]));
    report.groups = byOrphans.get(key)!.map((g) => ({
      ...g,
      instances: g.scripts.reduce((sum, s) => sum + (counts.get(s) ?? 0), 0),
    }));
  }

  const next: ISaveIndex = {
    reading: false,
    done: saves.length,
    total: saves.length,
    reports,
    current,
    lonely: await loneCosaves(folder),
  };
  publish(next);
  return next;
}

export interface IModUsage {
  character: string;
  saves: number;
  last: number;
  /** plugins du mod trouvés dans ces sauvegardes */
  plugins: string[];
  /** instances de ses scripts dans la plus récente */
  instances: number;
}

/** Ce que la partie en cours doit à ce mod ; undefined s'il n'y figure pas. */
export async function modUsage(
  api: IExtensionApi,
  modId: string,
  ready?: ISaveIndex,
): Promise<IModUsage | undefined> {
  const state: IState = api.getState();
  const gameId = activeGameId(state);
  if (gameId === undefined || !SAVE_SCRIPT_GAMES.has(gameId)) return undefined;
  const mod = state.persistent.mods[gameId]?.[modId];
  if (mod?.installationPath === undefined) return undefined;
  const idx = ready ?? (index.total > 0 && !index.reading ? index : await refreshSaveIndex(api));
  if (idx.current === undefined || idx.current === "") return undefined;
  const mine = Object.values(idx.reports)
    .filter((r) => r.character === idx.current && r.contents !== undefined)
    .sort((a, b) => b.created - a.created);
  if (mine.length === 0) return undefined;
  const root = path.join(installPathForGame(state, gameId), mod.installationPath);
  const plugins = await modPlugins(root);
  const scripts = await modScripts(root);
  const usedPlugins = new Set<string>();
  for (const r of mine) {
    for (const p of [...r.contents!.plugins, ...r.contents!.lightPlugins]) {
      if (plugins.has(p.toLowerCase())) usedPlugins.add(p);
    }
  }
  let instances = 0;
  for (const [name, n] of Object.entries(mine[0]!.contents!.scripts)) {
    if (scripts.has(name.toLowerCase())) instances += n;
  }
  if (usedPlugins.size === 0 && instances === 0) return undefined;
  return {
    character: idx.current,
    saves: mine.length,
    last: mine[0]!.created,
    plugins: [...usedPlugins],
    instances,
  };
}
