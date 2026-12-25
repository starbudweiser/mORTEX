/**
 * Versions du jeu gardées, pour l'onglet « Versions du jeu » de la Time Machine, et le suivi des
 * parties qui garde la version en place après une partie réussie.
 */
import path from "node:path";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";

import { useMainContext } from "@/contexts";
import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import { getGame } from "@/extensions/gamemode_management/util/getGame";
import type { IState } from "@/types/IState";
import { activeGameId } from "@/util/selectors";

import { onPluginsPlayEnded, onPluginsPlayStarted } from "../plugins/uncheckedGuard";
import {
  type IGameNow,
  type IKeptVersion,
  listVersions,
  privateBytes,
  readGameNow,
} from "./gameVersions";
import {
  changeSteamAutoUpdate,
  dllStats,
  type IDllStats,
  onPlayEnded,
  VERSIONS_CHANGED_EVENT,
  versionContext,
} from "./versionGuard";

export interface IVersionRow {
  kept: IKeptVersion;
  /** c'est la version en place */
  current: boolean;
  stats: IDllStats;
  /** place prise en propre par la copie */
  bytes: number;
  totalBytes: number;
}

export interface IGameVersionsView {
  supported: boolean;
  now?: IGameNow;
  /** la version en place n'a pas encore de copie */
  nowStats?: IDllStats;
  rows: IVersionRow[];
  loading: boolean;
}

export function useGameVersions(active: boolean) {
  const { api } = useMainContext();
  const gameId = useSelector(activeGameId);
  const [view, setView] = useState<IGameVersionsView>({
    supported: false,
    rows: [],
    loading: true,
  });
  const [busy, setBusy] = useState<string | undefined>(undefined);

  const refresh = useCallback(async () => {
    const ctx = versionContext(api);
    if (ctx === undefined) {
      setView({ supported: false, rows: [], loading: false });
      return;
    }
    const [now, versions] = await Promise.all([readGameNow(ctx.gamePath), listVersions(ctx.root)]);
    const nowInfo =
      now.version !== undefined
        ? [{ version: now.version, skse: now.skse, skseTarget: now.skseTarget }]
        : [];
    const stats = await dllStats(ctx.gamePath, [...nowInfo, ...versions]);
    const rows: IVersionRow[] = [];
    for (const [i, kept] of versions.entries()) {
      rows.push({
        kept,
        current: kept.exeSha === now.exeSha,
        stats: stats[nowInfo.length + i],
        bytes: await privateBytes(kept, ctx.gamePath),
        totalBytes: kept.files.reduce((sum, f) => sum + f.size, 0),
      });
    }
    // la version en place d'abord, puis la plus récente
    rows.sort((a, b) => Number(b.current) - Number(a.current));
    setView({ supported: true, now, nowStats: stats[0], rows, loading: false });
  }, [api]);

  useEffect(() => {
    if (!active) return undefined;
    void refresh();
    const update = () => void refresh();
    window.addEventListener(VERSIONS_CHANGED_EVENT, update);
    return () => window.removeEventListener(VERSIONS_CHANGED_EVENT, update);
  }, [active, refresh, gameId]);

  const setSteam = useCallback(
    async (mode: "always" | "launch") => {
      const ctx = versionContext(api);
      if (ctx === undefined || view.now?.manifest === undefined) return;
      setBusy("steam");
      try {
        await changeSteamAutoUpdate(ctx.gamePath, view.now.manifest, mode);
      } catch (err) {
        api.showErrorNotification?.(api.translate("Could not change the Steam setting"), err, {
          allowReport: false,
        });
      } finally {
        setBusy(undefined);
        void refresh();
      }
    },
    [api, refresh, view.now?.manifest],
  );

  return { api, view, busy, setBusy, refresh, setSteam };
}

/** À poser une fois dans la coque : garde la version en place après une partie réussie. */
export function useKeepVersionAfterPlay(): void {
  const { api } = useMainContext();
  const running = useSelector((state: IState) => state.session.base.toolsRunning);
  const gameId = useSelector(activeGameId);
  const gamePath = useSelector((state: IState) =>
    gameId === undefined ? undefined : discoveryByGame(state, gameId)?.path,
  );
  // début de la partie en cours : le lanceur SKSE s'arrête vite, le jeu prend le relais
  const playStart = useRef<number | undefined>(undefined);

  useEffect(() => {
    let exe: string | undefined;
    try {
      const file = getGame(gameId)?.executable?.();
      exe = file === undefined ? undefined : path.basename(file).toLowerCase();
    } catch {
      exe = undefined;
    }
    const isGame = (exeId: string) => {
      const name = path.basename(exeId).toLowerCase();
      return name === exe || /^skse\d*_loader/.test(name);
    };
    const starts = Object.entries(running ?? {})
      .filter(([exeId]) => isGame(exeId))
      .map(([, tool]) => tool.started);
    if (starts.length > 0) {
      if (playStart.current === undefined) void onPluginsPlayStarted(api, Math.min(...starts));
      playStart.current = Math.min(playStart.current ?? Infinity, ...starts);
    } else if (playStart.current !== undefined) {
      const started = playStart.current;
      playStart.current = undefined;
      void onPlayEnded(api, started);
      void onPluginsPlayEnded(api);
    }
  }, [running, gameId, gamePath, api]);
}
