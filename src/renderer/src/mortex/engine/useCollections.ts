/**
 * Les collections installées pour la page Collections : progression (mods requis installés
 * et activés, comme Vortex les compte), mise à jour disponible, installation en cours ou
 * interrompue. Les actions passent par les événements de l'extension Collections de Vortex.
 */
import { useEffect, useMemo, useReducer } from "react";
import { useSelector } from "react-redux";

import type InstallDriver from "@/extensions/collections/util/InstallDriver";
import { makeCollectionModsResolver } from "@/extensions/collections/util/resolveCollectionMods/resolveCollectionMods";
import type { IMod } from "@/extensions/mod_management/types/IMod";
import type { IState } from "@/types/IState";
import { modRuleId } from "@/util/collectionInstallSession";
import { activeGameId, activeProfile } from "@/util/selectors";

import { modLabel } from "./useHomeData";

export type CollectionStatus = "ok" | "update" | "installing" | "incomplete";

export interface ICollectionCard {
  id: string;
  name: string;
  /** mods requis (règles « requires » non ignorées) */
  total: number;
  /** mods requis installés et activés dans le profil actif */
  installed: number;
  status: CollectionStatus;
  fromNexus: boolean;
  editable: boolean;
}

const COLLECTION_TYPE = "collection";

export function useCollections(driver: InstallDriver | undefined) {
  const gameId = useSelector(activeGameId);
  const profile = useSelector(activeProfile);
  const mods = useSelector((state: IState) => state.persistent.mods[gameId]);

  // le pilote d'installation est un objet mutable : on se redessine à chacun de ses changements
  const [tick, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => driver?.onUpdate(() => bump()), [driver]);

  const resolver = useMemo(() => makeCollectionModsResolver(), []);

  const cards = useMemo<ICollectionCard[]>(() => {
    void tick;
    const all: Record<string, IMod> = mods ?? {};
    const installing =
      driver !== undefined && !driver.installDone ? driver.collection?.id : undefined;
    return Object.values(all)
      .filter((mod) => mod.type === COLLECTION_TYPE)
      .map((collection) => {
        const required = (collection.rules ?? []).filter(
          (rule) => rule.type === "requires" && !rule["ignored"],
        );
        const resolved = resolver(collection.rules, all);
        const installed = required.filter((rule) => {
          const mod = resolved.byRule.get(modRuleId(rule));
          return mod !== undefined && profile?.modState?.[mod.id]?.enabled === true;
        }).length;
        const attrs = collection.attributes ?? {};
        const newest = parseInt(String(attrs.newestVersion ?? ""), 10);
        const current = parseInt(String(attrs.version ?? ""), 10);
        const status: CollectionStatus =
          installing === collection.id
            ? "installing"
            : installed < required.length
              ? "incomplete"
              : Number.isFinite(newest) && Number.isFinite(current) && newest > current
                ? "update"
                : "ok";
        return {
          id: collection.id,
          name: modLabel(collection),
          total: required.length,
          installed,
          status,
          fromNexus: attrs.source === "nexus",
          editable: attrs.editable === true,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [mods, profile, driver, resolver, tick]);

  return { cards, gameId };
}
