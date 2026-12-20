/**
 * Pour l'assistant de résolution : quel mod installé fournit un fichier (un maître manquant,
 * par exemple), et l'activer ou le désactiver dans le profil actif, puis redéployer.
 */
import { stat } from "node:fs/promises";
import path from "node:path";

import { useCallback } from "react";
import { useDispatch, useStore } from "react-redux";

import { useMainContext } from "@/contexts";
import { installPathForGame } from "@/extensions/mod_management/selectors";
import { setModEnabled } from "@/extensions/profile_management/actions/profiles";
import type { IState } from "@/types/IState";
import { activeGameId, activeProfile } from "@/util/selectors";

import { modLabel } from "./useHomeData";

export interface IModProvider {
  modId: string;
  label: string;
  enabled: boolean;
}

/** Le mod qui contient ce fichier à sa racine (les plugins y sont toujours), s'il y en a un. */
export async function findModProvider(
  state: IState,
  fileName: string,
): Promise<IModProvider | undefined> {
  const gameId = activeGameId(state);
  const profile = activeProfile(state);
  const staging = installPathForGame(state, gameId);
  const mods = state.persistent.mods[gameId] ?? {};
  for (const mod of Object.values(mods)) {
    if (mod.installationPath === undefined) continue;
    try {
      await stat(path.join(staging, mod.installationPath, fileName));
    } catch {
      continue;
    }
    return {
      modId: mod.id,
      label: modLabel(mod),
      enabled: profile?.modState?.[mod.id]?.enabled === true,
    };
  }
  return undefined;
}

export function useModProvider() {
  const { api } = useMainContext();
  const dispatch = useDispatch();
  const store = useStore<IState>();

  const findProvider = useCallback(
    (fileName: string) => findModProvider(store.getState(), fileName),
    [store],
  );

  const setEnabled = useCallback(
    (modId: string, enabled: boolean) => {
      const profile = activeProfile(store.getState());
      if (profile === undefined) return;
      dispatch(setModEnabled(profile.id, modId, enabled));
    },
    [dispatch, store],
  );

  const deploy = useCallback(() => {
    api.events.emit("deploy-mods", () => undefined);
  }, [api]);

  return { findProvider, setEnabled, deploy };
}
