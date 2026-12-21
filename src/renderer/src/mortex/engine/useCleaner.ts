/**
 * Nettoyage d'un plugin : lit le plugin et ses maîtres, le nettoie (cleaner/clean.ts), garde
 * l'original, écrit le résultat et redéploie si le plugin vient d'un mod. Chaque nettoyage
 * laisse une sauvegarde (dossier userData/<jeu>/mortex-cleaner/<id>) avec un manifeste, si
 * bien qu'on peut revenir en arrière même après avoir relancé l'appli.
 *
 * Où écrire : un plugin installé par un mod est nettoyé dans le dossier du mod (la copie
 * déployée suit au déploiement) ; un plugin du jeu (DLC, Creation Club) l'est sur place.
 * Les fonctions sans React servent aussi à la CLI et au serveur MCP (engine/automation.ts).
 */
import { copyFile, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import i18next from "i18next";
import { useCallback, useMemo } from "react";

import { useMainContext } from "@/contexts";
import { installPathForGame } from "@/extensions/mod_management/selectors";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import getVortexPath from "@/util/getVortexPath";
import { activeGameId } from "@/util/selectors";

import { cleanPlugin, type ICleanReport } from "./cleaner/clean";
import { loadStrings, type StringLookup } from "./cleaner/strings";

/**
 * Jeux que le nettoyeur gère : seulement ceux dont les résultats ont été comparés à xEdit
 * (477 cas sur 44 plugins, Skyrim SE). Skyrim VR a le même format d'enregistrements. Enderal,
 * Fallout 3, New Vegas et Fallout 4 ont chacun leur schéma, pas encore validé.
 */
const BASE_MASTER: Record<string, string> = {
  skyrimse: "Skyrim.esm",
  skyrimvr: "Skyrim.esm",
};

export const canClean = (gameId: string): boolean => BASE_MASTER[gameId] !== undefined;

/** Le message de refus, traduit : menu, CLI et serveur MCP disent la même chose. */
export const CLEANER_UNSUPPORTED = "The cleaner only handles Skyrim SE";

/** Ce qu'il faut savoir d'un plugin pour le nettoyer. */
export interface ICleanTarget {
  id: string;
  name: string;
  filePath: string;
  masters: string[];
}

export interface ICleanOutcome {
  /** rapport sans le fichier produit */
  report: ICleanReport;
  /** identifiant de la sauvegarde, absent s'il n'y avait rien à faire */
  backupId?: string;
  undo?: () => Promise<void>;
}

interface IManifest {
  plugin: string;
  gameId: string;
  target: string;
  fromMod: boolean;
  created: number;
}

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

async function replaceFile(target: string, content: Buffer): Promise<void> {
  const tmp = `${target}.mortex-tmp`;
  await writeFile(tmp, content);
  await rename(tmp, target);
}

const backupRoot = (gameId: string) =>
  path.join(getVortexPath("userData"), gameId, "mortex-cleaner");

/** Le fichier à réécrire : la copie du mod si le plugin en vient, sinon celle du dossier Data. */
async function sourceOf(
  state: IState,
  target: ICleanTarget,
): Promise<{ file: string; fromMod: boolean }> {
  const gameId = activeGameId(state);
  const plugin = (state.session as any).plugins?.pluginList?.[target.id];
  const modId: string | undefined = plugin?.modId || undefined;
  const mod = modId ? state.persistent.mods[gameId]?.[modId] : undefined;
  if (mod?.installationPath !== undefined) {
    const staged = path.join(installPathForGame(state, gameId), mod.installationPath, target.name);
    if (await exists(staged)) return { file: staged, fromMod: true };
  }
  return { file: target.filePath, fromMod: false };
}

/**
 * Redéploie le seul mod dont on vient de réécrire un plugin. Un déploiement complet vérifierait
 * d'abord les changements externes : la copie déployée (clone APFS ou lien physique) ne
 * correspond plus au fichier du mod, et Vortex ouvrirait « External Changes ». Le redéploiement
 * d'un seul mod remplace le fichier déployé sans cette vérification. Sans mod identifiable
 * (sauvegarde ancienne), on retombe sur le déploiement complet.
 */
export async function redeployStaged(api: IExtensionApi, file: string): Promise<void> {
  const state = api.getState();
  const gameId = activeGameId(state);
  const rel = path.relative(installPathForGame(state, gameId), file);
  const folder = rel.split(path.sep)[0];
  const mod = Object.values(state.persistent.mods[gameId] ?? {}).find(
    (entry) => entry.installationPath === folder,
  );
  if (mod === undefined || rel.startsWith("..")) {
    api.events.emit("deploy-mods", () => undefined);
    return;
  }
  await api.emitAndAwait("deploy-single-mod", gameId, mod.id, true);
}

/**
 * Tables de textes des maîtres, gardées d'une analyse à l'autre (les fichiers du jeu et du
 * Creation Club ne changent pas pendant une session) ; celles du plugin sont relues à chaque fois.
 */
const masterStrings = new Map<string, Promise<StringLookup | undefined>>();

async function stringsFor(
  dataDir: string,
  plugin: string,
  masters: string[],
): Promise<{ plugin?: StringLookup; masters: Map<string, StringLookup> }> {
  const own = await loadStrings(dataDir, plugin).catch(() => undefined);
  const result = new Map<string, StringLookup>();
  for (const name of masters) {
    const key = `${dataDir}|${name.toLowerCase()}|${own?.language ?? ""}`;
    let pending = masterStrings.get(key);
    if (pending === undefined) {
      pending = loadStrings(dataDir, name, own?.language).then(
        (r) => r?.lookup,
        () => undefined,
      );
      masterStrings.set(key, pending);
    }
    const lookup = await pending;
    if (lookup !== undefined) result.set(name.toLowerCase(), lookup);
  }
  return { plugin: own?.lookup, masters: result };
}

/** Analyse sans rien écrire : ce que le nettoyage ferait (le rapport porte le fichier produit). */
export async function analyseTarget(
  api: IExtensionApi,
  target: ICleanTarget,
  cache = new Map<string, Buffer>(),
): Promise<ICleanReport> {
  const state = api.getState();
  const gameId = activeGameId(state);
  if (!canClean(gameId)) throw new Error(i18next.t(CLEANER_UNSUPPORTED));
  const pluginList = ((state.session as any).plugins?.pluginList ?? {}) as Record<
    string,
    { filePath: string }
  >;
  const { file } = await sourceOf(state, target);
  const buf = await readFile(file);
  const masters = new Map<string, Buffer>();
  for (const name of target.masters) {
    const key = name.toLowerCase();
    let data = cache.get(key);
    if (data === undefined) {
      const masterPath = pluginList[key]?.filePath;
      if (masterPath === undefined) continue;
      data = await readFile(masterPath);
      cache.set(key, data);
    }
    masters.set(key, data);
  }
  // les textes localisés se comparent par leur texte : tables lues dans le dossier Data du jeu
  const strings = await stringsFor(path.dirname(target.filePath), target.name, target.masters);
  return cleanPlugin(buf, masters, BASE_MASTER[gameId], strings);
}

/** Remet un plugin tel qu'il était avant le nettoyage enregistré sous cet identifiant. */
/** Identifiant de sauvegarde tel que cleanTarget le fabrique : horodatage, tiret, nom sûr. */
const BACKUP_ID = /^\d{10,}-[A-Za-z0-9._-]+$/;
const PLUGIN_FILE = /^[^/\\]+\.(esp|esm|esl)$/i;

/** Le chemin est-il sous ce dossier (sans en sortir par « .. ») ? */
const isInside = (root: string, file: string): boolean => {
  const rel = path.relative(root, file);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
};

/**
 * Remet le plugin d'avant le nettoyage. L'identifiant peut venir de la CLI ou du MCP : il est
 * vérifié, et le manifeste aussi (nom de plugin simple, fichier cible connu du jeu ou rangé
 * dans le dossier des mods), pour qu'une sauvegarde ne puisse écrire nulle part ailleurs.
 */
export async function undoCleaningBackup(api: IExtensionApi, backupId: string): Promise<void> {
  if (!BACKUP_ID.test(backupId) || backupId.includes("..")) {
    throw new Error(`Invalid backup id: ${backupId}`);
  }
  const state = api.getState();
  const gameId = activeGameId(state);
  const dir = path.join(backupRoot(gameId), backupId);
  const manifest = JSON.parse(await readFile(path.join(dir, "manifest.json"), "utf8")) as IManifest;
  const plugin = String(manifest.plugin ?? "");
  const target = path.resolve(String(manifest.target ?? ""));
  const known = Object.values(
    ((state.session as any).plugins?.pluginList ?? {}) as Record<string, { filePath?: string }>,
  ).map((entry) =>
    entry.filePath !== undefined ? path.resolve(entry.filePath).toLowerCase() : "",
  );
  const valid =
    manifest.gameId === gameId &&
    PLUGIN_FILE.test(plugin) &&
    path.basename(target).toLowerCase() === plugin.toLowerCase() &&
    (known.includes(target.toLowerCase()) || isInside(installPathForGame(state, gameId), target));
  if (!valid) throw new Error(`Backup ${backupId} does not match a plugin of this game`);
  await replaceFile(target, await readFile(path.join(dir, plugin)));
  if (manifest.fromMod) await redeployStaged(api, target);
}

/** Nettoie pour de bon : sauvegarde, écriture, redéploiement si besoin. */
export async function cleanTarget(
  api: IExtensionApi,
  target: ICleanTarget,
  cache?: Map<string, Buffer>,
): Promise<ICleanOutcome> {
  const state = api.getState();
  const gameId = activeGameId(state);
  const report = await analyseTarget(api, target, cache);
  const output = report.output;
  const plain = { ...report, output: undefined };
  if (output === undefined) return { report: plain };

  const { file, fromMod } = await sourceOf(state, target);
  const backupId = `${Date.now()}-${target.id.replace(/[^a-z0-9._-]/gi, "_")}`;
  const dir = path.join(backupRoot(gameId), backupId);
  await mkdir(dir, { recursive: true });
  const pluginFile = path.basename(target.name);
  await copyFile(file, path.join(dir, pluginFile));
  const manifest: IManifest = {
    plugin: pluginFile,
    gameId,
    target: file,
    fromMod,
    created: Date.now(),
  };
  await writeFile(path.join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
  await replaceFile(file, output);
  if (fromMod) await redeployStaged(api, file);

  return { report: plain, backupId, undo: () => undoCleaningBackup(api, backupId) };
}

export function useCleaner() {
  const { api } = useMainContext();
  const analyse = useCallback(
    (row: ICleanTarget, cache?: Map<string, Buffer>) => analyseTarget(api, row, cache),
    [api],
  );
  const clean = useCallback(
    (row: ICleanTarget, cache?: Map<string, Buffer>) => cleanTarget(api, row, cache),
    [api],
  );
  return useMemo(() => ({ analyse, clean }), [analyse, clean]);
}
