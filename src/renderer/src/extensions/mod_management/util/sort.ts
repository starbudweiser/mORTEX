import * as path from "path";

import { unknownToError, type VortexModId } from "@vortex/shared";
import { CycleError } from "@vortex/shared/errors";
import { alg, Graph } from "graphlib";
import * as _ from "lodash";
import type { ILookupResult, IRule } from "modmeta-db";

import { log } from "../../../logging";
import type { IExtensionApi } from "../../../types/IExtensionContext";
import { ProcessCanceled } from "../../../util/CustomErrors";
import { getSafe } from "../../../util/storeHelper";
import { downloadPathForGame } from "../../download_management/selectors";
import type { IProfile, IProfileMod } from "../../profile_management/types/IProfile";
import { setModAttribute } from "../actions/mods";
import type { IMod } from "../types/IMod";
import { findModByRef } from "./findModByRef";
import { showCycles } from "./showCycles";

let sortModsCache: {
  id: { gameId: string; mods: IMod[] };
  sorted: Promise<IMod[]>;
} = {
  id: { gameId: undefined, mods: [] },
  sorted: Promise.resolve([]),
};

/** mORTEX : le refus de trier porte aussi un ordre utilisable, pour ne pas bloquer le déploiement */
export class SortCycleError extends CycleError {
  public readonly fallback: IMod[];

  constructor(cycles: string[][], fallback: IMod[]) {
    super(cycles);
    this.fallback = fallback;
  }
}

/** Ordre des mods sans les règles qui ferment une boucle : elles se contredisent, autant les ignorer. */
function orderIgnoringCycles(dependencies: Graph): string[] {
  const acyclic = new Graph();
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (node: string) => {
    visiting.add(node);
    for (const next of dependencies.successors(node) || []) {
      if (visiting.has(next)) {
        continue;
      }
      acyclic.setEdge(node, next);
      if (!visited.has(next)) {
        visit(next);
      }
    }
    visiting.delete(node);
    visited.add(node);
  };
  for (const node of dependencies.nodes()) {
    acyclic.setNode(node);
    if (!visited.has(node)) {
      visit(node);
    }
  }
  return alg.topsort(acyclic);
}

function sortMods(gameId: string, mods: IMod[], api: IExtensionApi): Promise<IMod[]> {
  if (mods.length === 0) {
    // don't flush the cache if the input is empty
    return Promise.resolve([]);
  }

  if (sortModsCache.id.gameId === gameId && _.isEqual(sortModsCache.id.mods, mods)) {
    return sortModsCache.sorted;
  }

  const startTime = Date.now();
  log("info", "sorting mods", { modCount: mods.length });

  // if the graphlib library throws a custom exception it may not contain a stack trace, so prepare
  // one we can use
  const stackErr = new Error();

  const dependencies = new Graph();
  // counting only effective rules, for mods that are actually installed
  let numRules: number = 0;

  // keyed by mod id so each rule resolves its target through the shared findModByRef (with its
  // idHint/md5Hint fast-paths) instead of an O(mods) scan per rule. Reused for the final lookup.
  const modsById: { [modId: string]: IMod } = {};
  for (const mod of mods) {
    modsById[mod.id] = mod;
  }

  const modMapper = (mod: IMod) => {
    let downloadGame = getSafe(mod.attributes, ["downloadGame"], gameId);
    if (Array.isArray(downloadGame)) {
      downloadGame = downloadGame[0];
    }

    const state = api.getState();
    const downloadPath = downloadPathForGame(state, downloadGame);
    const fileName = getSafe(mod.attributes, ["fileName"], undefined);
    const filePath = fileName !== undefined ? path.join(downloadPath, fileName) : undefined;
    const effectiveGameId = mod.attributes?.downloadGame || gameId;

    return api
      .lookupModMeta({
        fileMD5: getSafe(mod.attributes, ["fileMD5"], undefined),
        fileSize: getSafe(mod.attributes, ["fileSize"], undefined),
        filePath,
        gameId: effectiveGameId,
      })
      .catch(() => [])
      .then((metaInfo: ILookupResult[]) => {
        if (metaInfo.length > 0 && mod.attributes.fileMD5 === undefined) {
          api.store.dispatch(setModAttribute(gameId, mod.id, "fileMD5", metaInfo[0].value.fileMD5));
        }
        const rules = [].concat(getSafe(metaInfo, [0, "value", "rules"], []), mod.rules || []);
        rules.forEach((rule: IRule) => {
          const ref = findModByRef(rule.reference, modsById, { gameId, modId: mod.id });
          if (ref !== undefined) {
            ++numRules;
            if (rule.type === "before") {
              dependencies.setEdge(mod.id, ref.id);
            } else if (rule.type === "after") {
              dependencies.setEdge(ref.id, mod.id);
            }
          }
        });
        return Promise.resolve();
      });
  };

  mods.forEach((mod) => {
    dependencies.setNode(mod.id);
  });

  const sorted = Promise.all(mods.map(modMapper))
    .catch((err: Error) => {
      log("error", "failed to sort mods", {
        msg: err.message,
        stack: err.stack,
      });
    })
    .then(() => {
      try {
        const res = alg.topsort(dependencies);
        api.dismissNotification("mod-cycle-warning");
        const elapsed = Math.floor((Date.now() - startTime) / 100) / 10;
        log("info", "done sorting mods", { elapsed, numRules });
        return Promise.resolve(res.map((id) => modsById[id]));
      } catch (err) {
        // exception type not included in typings
        if (err instanceof (alg.topsort as any).CycleException) {
          const res = new SortCycleError(
            alg.findCycles(dependencies),
            orderIgnoringCycles(dependencies).map((id) => modsById[id]),
          );
          res.stack = stackErr.stack;
          return Promise.reject(res);
        } else {
          return Promise.reject(err);
        }
      }
    });

  sortModsCache = { id: { gameId, mods }, sorted };

  return sorted;
}

export function doSortMods(
  api: IExtensionApi,
  profile: IProfile,
  mods: { [modId: string]: IMod },
  includeModId?: VortexModId,
) {
  // sort (all) mods based on their dependencies so the right files get activated
  const modState: { [id: string]: IProfileMod } = profile !== undefined ? profile.modState : {};
  const unsorted = Object.keys(mods)
    .map((key: string) => mods[key])
    .filter(
      (mod: IMod) => mod.id === includeModId || getSafe(modState, [mod.id, "enabled"], false),
    );

  return sortMods(profile.gameId, unsorted, api).catch((unknownErr) => {
    const err = unknownToError(unknownErr);
    // mORTEX : des règles contradictoires (souvent celles d'une collection) ne doivent pas priver le
    // joueur de ses mods : on déploie dans un ordre par défaut et on le dit
    if (unknownErr instanceof SortCycleError) {
      api.sendNotification({
        id: "mod-cycle-warning",
        type: "warning",
        message: "Some mods have contradictory rules: they were deployed in a default order",
        actions: [
          {
            title: "Show",
            action: () => showCycles(api, unknownErr.cycles, profile.gameId),
          },
        ],
      });
      return unknownErr.fallback;
    }
    if (unknownErr instanceof CycleError) {
      throw new ProcessCanceled(
        "Deployment is not possible when you have cyclical mod rules. " + err.message,
      );
    }
    throw unknownErr;
  });
}

export default sortMods;
