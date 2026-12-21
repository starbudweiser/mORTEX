/**
 * Nettoyage et résolution des conflits de plugins sans interface, pour la ligne de commande
 * et le serveur MCP de mORTEX. Mêmes règles que la page Plugins (buildRows, buildFixes,
 * cleanTarget) ; marche même si la page n'a jamais été ouverte : les en-têtes sont lus et
 * LOOT interrogé à la demande.
 */
import i18next from "i18next";

import { setPluginEnabled } from "@/extensions/gamebryo_plugin_management/actions/loadOrder";
import type { IPluginLoadOrderEntry } from "@/extensions/gamebryo_plugin_management/types/IPluginLoadOrderEntry";
import type {
  IPlugins,
  IPluginsLoot,
} from "@/extensions/gamebryo_plugin_management/types/IPlugins";
import {
  gameSupported,
  nativePlugins,
  supportsESL,
} from "@/extensions/gamebryo_plugin_management/util/gameSupport";
import { setModEnabled } from "@/extensions/profile_management/actions/profiles";
import type { IExtensionApi } from "@/types/IExtensionContext";
import { activeGameId, activeProfile } from "@/util/selectors";

import type { ICleanReport } from "./cleaner/clean";
import { buildFixes, type IFix, type IResolveActions, mastersToLookUp, type Undo } from "./fixes";
import {
  analyseTarget,
  canClean,
  CLEANER_UNSUPPORTED,
  cleanTarget,
  type ICleanTarget,
  undoCleaningBackup,
} from "./useCleaner";
import { findModProvider, type IModProvider } from "./useModProvider";
import { buildRows, type IPluginRow, parseAll } from "./usePlugins";

/** Rapport de nettoyage, sans le fichier produit. */
export type ICleaningReport = Omit<ICleanReport, "output">;

export interface IPluginProblem {
  /** identifiant stable tant que le problème existe (à repasser à applyPluginFix) */
  id: string;
  kind: IFix["kind"];
  plugin: string;
  label: string;
  text: string;
  choices: Array<{ key: string; label: string; changesSomething: boolean }>;
  defaultChoice: string;
  /** texte venu de la masterlist de LOOT : à citer avec sa licence */
  source?: string;
}

const LOOT_SOURCE = "LOOT masterlist (CC BY-NC-SA 4.0), https://github.com/loot/skyrimse";

function translator(api: IExtensionApi) {
  return (key: string, options?: Record<string, unknown>) =>
    api.translate(key, { ...(options ?? {}), replace: options });
}

/** Réponse de LOOT pour ces plugins ; vide si LOOT n'est pas prêt dans le délai. */
function lootDetails(
  api: IExtensionApi,
  gameId: string,
  ids: string[],
  timeoutMs = 30_000,
): Promise<IPluginsLoot> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({}), timeoutMs);
    api.events.emit("plugin-details", gameId, ids, (res: IPluginsLoot) => {
      clearTimeout(timer);
      resolve(res ?? {});
    });
  });
}

function requireGame(api: IExtensionApi): string {
  const gameId = activeGameId(api.getState());
  if (!gameSupported(gameId)) throw new Error("The active game has no plugins to manage");
  return gameId;
}

/** Toutes les lignes de plugins, comme la page les calcule. */
export async function loadPluginRows(api: IExtensionApi): Promise<IPluginRow[]> {
  const gameId = requireGame(api);
  const state = api.getState();
  const pluginList = ((state.session as any).plugins?.pluginList ?? {}) as IPlugins;
  const loadOrder = ((state as any).loadOrder ?? {}) as Record<string, IPluginLoadOrderEntry>;
  const [parsed, loot] = await Promise.all([
    parseAll(pluginList, gameId),
    lootDetails(api, gameId, Object.keys(pluginList)),
  ]);
  return buildRows({
    pluginList,
    loadOrder,
    parsed,
    loot,
    mods: state.persistent.mods[gameId] ?? {},
    language: state.settings.interface.language,
    natives: nativePlugins(gameId),
    lightGame: supportsESL(gameId),
  });
}

async function cleanTargetFor(api: IExtensionApi, pluginId: string): Promise<ICleanTarget> {
  const gameId = requireGame(api);
  if (!canClean(gameId)) throw new Error(i18next.t(CLEANER_UNSUPPORTED));
  const id = pluginId.toLowerCase();
  const pluginList = ((api.getState().session as any).plugins?.pluginList ?? {}) as IPlugins;
  const plugin = pluginList[id];
  if (plugin === undefined) throw new Error(`Unknown plugin: ${pluginId}`);
  const parsed = await parseAll({ [id]: plugin }, gameId);
  const name = plugin.filePath
    .split(/[\\/]/)
    .pop()!
    .replace(/\.ghost$/i, "");
  return { id, name, filePath: plugin.filePath, masters: parsed[id]?.masterList ?? [] };
}

/** Ce que le nettoyage ferait, sans rien écrire. */
export async function analyseCleaning(
  api: IExtensionApi,
  pluginId: string,
): Promise<ICleaningReport> {
  const { output: _ignored, ...report } = await analyseTarget(
    api,
    await cleanTargetFor(api, pluginId),
  );
  return report;
}

/** Nettoie le plugin ; backupId (absent s'il n'y avait rien à faire) permet undoCleaning. */
export async function cleanPluginFile(
  api: IExtensionApi,
  pluginId: string,
): Promise<{ report: ICleaningReport; backupId?: string }> {
  const outcome = await cleanTarget(api, await cleanTargetFor(api, pluginId));
  const { output: _ignored, ...report } = outcome.report;
  return { report, backupId: outcome.backupId };
}

/** Remet le plugin tel qu'avant le nettoyage (identifiant rendu par cleanPluginFile). */
export function undoCleaning(api: IExtensionApi, backupId: string): Promise<void> {
  return undoCleaningBackup(api, backupId);
}

function automationActions(api: IExtensionApi): IResolveActions {
  const gameId = activeGameId(api.getState());
  return {
    setEnabled: (row, on) => api.store.dispatch(setPluginEnabled(row.name, on)),
    clean: canClean(gameId)
      ? async (row) =>
          (
            await cleanTarget(api, {
              id: row.id,
              name: row.name,
              filePath: row.filePath,
              masters: row.masters,
            })
          ).undo
      : undefined,
    findProvider: (fileName) => findModProvider(api.getState(), fileName),
    setModEnabled: (modId, enabled) => {
      const profile = activeProfile(api.getState());
      if (profile !== undefined) api.store.dispatch(setModEnabled(profile.id, modId, enabled));
    },
    deploy: () => api.events.emit("deploy-mods", () => undefined),
  };
}

async function currentFixes(api: IExtensionApi): Promise<IFix[]> {
  const rows = await loadPluginRows(api);
  const problems = rows.filter((r) => ["missing", "conf", "error", "clean"].includes(r.status));
  const providers: Record<string, IModProvider | null> = {};
  for (const master of mastersToLookUp(problems, rows)) {
    providers[master] = (await findModProvider(api.getState(), master)) ?? null;
  }
  return buildFixes(problems, rows, providers, automationActions(api), translator(api));
}

/** Les problèmes de plugins que l'assistant sait résoudre, avec leurs choix. */
export async function listPluginProblems(api: IExtensionApi): Promise<IPluginProblem[]> {
  return (await currentFixes(api)).map((fix) => ({
    id: fix.id,
    kind: fix.kind,
    plugin: fix.plugin,
    label: fix.pill.label,
    text: fix.text,
    choices: fix.choices.map((c) => ({
      key: c.key,
      label: c.label,
      changesSomething: c.run !== undefined,
    })),
    defaultChoice: fix.initial,
    source: fix.fromLoot ? LOOT_SOURCE : undefined,
  }));
}

const undos = new Map<string, Undo>();
/** les annulations gardées en mémoire : les plus anciennes partent au-delà de ce nombre */
const MAX_UNDOS = 50;
let undoCounter = 0;

/** Applique un choix ; undoId (absent si le choix ne change rien) permet undoPluginFix. */
export async function applyPluginFix(
  api: IExtensionApi,
  problemId: string,
  choiceKey: string,
): Promise<{ applied: boolean; undoId?: string }> {
  const fix = (await currentFixes(api)).find((f) => f.id === problemId);
  if (fix === undefined) throw new Error(`Unknown or already solved problem: ${problemId}`);
  const choice = fix.choices.find((c) => c.key === choiceKey);
  if (choice === undefined) {
    throw new Error(
      `Unknown choice "${choiceKey}" (possible: ${fix.choices.map((c) => c.key).join(", ")})`,
    );
  }
  if (choice.run === undefined) return { applied: false };
  const undo = await choice.run();
  if (choice.changesMods === true) api.events.emit("deploy-mods", () => undefined);
  if (undo === undefined) return { applied: true };
  const undoId = `fix-${Date.now()}-${++undoCounter}`;
  undos.set(undoId, async () => {
    await undo();
    if (choice.changesMods === true) api.events.emit("deploy-mods", () => undefined);
  });
  while (undos.size > MAX_UNDOS) undos.delete(undos.keys().next().value as string);
  return { applied: true, undoId };
}

/** Défait un choix appliqué pendant cette session de l'appli. */
export async function undoPluginFix(api: IExtensionApi, undoId: string): Promise<void> {
  void api;
  const undo = undos.get(undoId);
  if (undo === undefined) throw new Error(`Unknown undo id (or already undone): ${undoId}`);
  undos.delete(undoId);
  await undo();
}
