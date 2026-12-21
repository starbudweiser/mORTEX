/**
 * mORTEX : nettoyage des plugins (ITM, UDR, navmeshes) et assistant de résolution des
 * problèmes de plugins (maîtres manquants, incompatibilités, erreurs LOOT), pour l'API de
 * contrôle. La logique est dans `mortex/engine/automation.ts`, partagée avec la page Plugins.
 */
import i18next from "i18next";

import {
  analyseCleaning,
  applyPluginFix,
  cleanPluginFile,
  listPluginProblems,
  undoCleaning,
  undoPluginFix,
} from "../../mortex/engine/automation";
import { canClean, CLEANER_UNSUPPORTED } from "../../mortex/engine/useCleaner";
import type { IExtensionApi } from "../../types/IExtensionContext";
import { activeGameId } from "../../util/selectors";

type Args = Record<string, unknown>;

class CleaningError extends Error {}

/**
 * Refuse avant de demander l'accord de l'utilisateur : inutile de lui faire approuver un
 * nettoyage qui sera refusé pour ce jeu.
 */
export function assertCleanerGame(api: IExtensionApi): void {
  if (!canClean(activeGameId(api.getState()))) {
    throw new CleaningError(i18next.t(CLEANER_UNSUPPORTED));
  }
}

export const isCleaningError = (err: unknown): err is CleaningError => err instanceof CleaningError;

function need(args: Args, key: string): string {
  const value = args[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new CleaningError(`missing argument "${key}"`);
  }
  return value.trim();
}

export const CLEANING_COMMANDS: Record<string, (api: IExtensionApi, args: Args) => unknown> = {
  /** Ce que le nettoyage retirerait, sans rien écrire. */
  "plugin.clean.check": async (api, args) => {
    const plugin = need(args, "plugin");
    return { plugin, ...(await analyseCleaning(api, plugin)) };
  },

  /** Nettoie le plugin (sauvegarde gardée) ; backupId sert à plugin.clean.undo. */
  "plugin.clean": async (api, args) => {
    const plugin = need(args, "plugin");
    const { report, backupId } = await cleanPluginFile(api, plugin);
    return { plugin, cleaned: backupId !== undefined, backupId, ...report };
  },

  "plugin.clean.undo": async (api, args) => {
    await undoCleaning(api, need(args, "backupId"));
    return { undone: true };
  },

  /** Problèmes que l'assistant sait résoudre, avec leurs choix (filtre kind facultatif). */
  "plugins.problems": async (api, args) => {
    const kind = typeof args.kind === "string" ? args.kind : undefined;
    const problems = await listPluginProblems(api);
    return kind === undefined ? problems : problems.filter((p) => p.kind === kind);
  },

  /** Applique un choix de l'assistant ; undoId sert à plugins.problem.undo. */
  "plugins.problem.fix": async (api, args) => {
    const problem = need(args, "problem");
    const choice = need(args, "choice");
    return { problem, choice, ...(await applyPluginFix(api, problem, choice)) };
  },

  /** Applique à chaque problème son choix proposé (ou seulement ceux d'un type). */
  "plugins.problems.fix_all": async (api, args) => {
    const kind = typeof args.kind === "string" ? args.kind : undefined;
    const results: Array<{
      problem: string;
      choice: string;
      applied: boolean;
      undoId?: string;
      error?: string;
    }> = [];
    for (const p of await listPluginProblems(api)) {
      if (kind !== undefined && p.kind !== kind) continue;
      try {
        results.push({
          problem: p.id,
          choice: p.defaultChoice,
          ...(await applyPluginFix(api, p.id, p.defaultChoice)),
        });
      } catch (err) {
        // un choix précédent a pu résoudre ce problème : on le note et on continue
        results.push({
          problem: p.id,
          choice: p.defaultChoice,
          applied: false,
          error: (err as Error).message,
        });
      }
    }
    return { results, remaining: (await listPluginProblems(api)).length };
  },

  "plugins.problem.undo": async (api, args) => {
    await undoPluginFix(api, need(args, "undoId"));
    return { undone: true };
  },
};
