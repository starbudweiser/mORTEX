/**
 * Plugins SKSE du jeu actif : le rapport de skse.ts, plus le mod qui fournit chaque DLL.
 * Recalculé quand le jeu change, après un déploiement, et à la demande (bouton, feuille).
 */
import { useCallback, useEffect, useState } from "react";
import { useSelector, useStore } from "react-redux";

import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import type { IState } from "@/types/IState";
import { activeGameId } from "@/util/selectors";

import { checkSksePlugins, type ISksePlugin, type ISkseReport } from "./skse";
import { findModProvider, type IModProvider } from "./useModProvider";

export interface ISksePluginRow extends ISksePlugin {
  provider?: IModProvider;
}

export interface ISkseView extends Omit<ISkseReport, "plugins"> {
  plugins: ISksePluginRow[];
  /** DLL qui ne se chargeront pas (les DLL d'appoint ne comptent pas) */
  failing: ISksePluginRow[];
  /** plugins SKSE véritables (les DLL d'appoint ne comptent pas) */
  total: number;
}

export const SKSE_GAMES = new Set(["skyrimse"]);
export const SKSE_CHANGED_EVENT = "mortex-skse-changed";

/** Rapport complet pour l'état donné ; undefined si le jeu actif n'utilise pas SKSE64. */
export async function sksePluginsView(state: IState): Promise<ISkseView | undefined> {
  const gameId = activeGameId(state);
  const gamePath = gameId === undefined ? undefined : discoveryByGame(state, gameId)?.path;
  if (gamePath === undefined || !SKSE_GAMES.has(gameId)) return undefined;
  const report = await checkSksePlugins(gamePath);
  const plugins: ISksePluginRow[] = report.plugins;
  const failing = plugins.filter((p) => !p.loads);
  for (const row of failing) {
    row.provider = await findModProvider(state, `SKSE/Plugins/${row.file}`);
  }
  return { ...report, plugins, failing, total: plugins.filter((p) => p.helper !== true).length };
}

export function useSkse(): { view?: ISkseView; refresh: () => void } {
  const store = useStore<IState>();
  const gameId = useSelector((state: IState) => activeGameId(state));
  const gamePath = useSelector((state: IState) =>
    gameId === undefined ? undefined : discoveryByGame(state, gameId)?.path,
  );
  const lastDeploy = useSelector(
    (state: IState) =>
      (state.persistent as unknown as { deployment?: { needToDeploy?: Record<string, boolean> } })
        .deployment?.needToDeploy?.[gameId ?? ""],
  );
  const [view, setView] = useState<ISkseView>();
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    const onChange = () => refresh();
    window.addEventListener(SKSE_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(SKSE_CHANGED_EVENT, onChange);
  }, [refresh]);

  useEffect(() => {
    if (gamePath === undefined || gameId === undefined || !SKSE_GAMES.has(gameId)) {
      setView(undefined);
      return undefined;
    }
    let live = true;
    void sksePluginsView(store.getState()).then(
      (next) => live && setView(next),
      () => live && setView(undefined),
    );
    return () => {
      live = false;
    };
  }, [store, gamePath, gameId, lastDeploy, tick]);

  return { view, refresh };
}
