/**
 * La nouvelle interface de mORTEX ne lit jamais les vues de Vortex : elle lit le moteur (état
 * Redux, fichiers, événements) par ces fonctions. Ici, tout ce que montre l'Accueil.
 */
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import { useMainContext } from "@/contexts";
import { discoveryByGame, gameName } from "@/extensions/gamemode_management/selectors";
import type { IHistoryEvent, IHistoryStack } from "@/extensions/history_management/types";
import { useDeployMods } from "@/extensions/mod_management/hooks/useDeployMods.hook";
import type { IMod } from "@/extensions/mod_management/types/IMod";
import { findModByRef } from "@/extensions/mod_management/util/findModByRef";
import { modHasUpdate } from "@/extensions/mod_management/util/mod_has_update/modHasUpdate";
import { isRequiredRule } from "@/extensions/mod_management/util/testModReference";
import { CHANGED_EVENT, previousSnapshots } from "@/extensions/time_machine/timeMachineApi";
import type { IState } from "@/types/IState";
import local from "@/util/local";
import type { ISnapshot } from "@/util/macos/timeMachine";
import { activeGameId, activeProfile } from "@/util/selectors";

import { useBottle, useCloneStats } from "./useBottle";

const EMPTY_MODS: Record<string, IMod> = {};

export interface IHomeCollection {
  id: string;
  name: string;
  missing: number;
}

export interface IHomeActivity {
  stackId: string;
  event: IHistoryEvent;
  label: string;
  /** l'annulation possible, avec son libellé ; absente si l'événement ne s'annule pas */
  revert?: { label: string; run: () => Promise<void> };
}

export interface IHomeDownload {
  id: string;
  name: string;
  percent: number;
  state: string;
  received: number;
  size: number;
}

/** Nom lisible d'un mod, comme dans la page Mods. */
export const modLabel = (mod: IMod): string =>
  (mod.attributes?.customFileName as string | undefined) ??
  (mod.attributes?.logicalFileName as string | undefined) ??
  (mod.attributes?.name as string | undefined) ??
  mod.id;

const exists = (p: string) =>
  stat(p).then(
    () => true,
    () => false,
  );

/** Les mods installés du jeu actif. */
function useInstalledMods(gameId: string | undefined): IMod[] {
  const mods = useSelector((state: IState) =>
    gameId === undefined ? EMPTY_MODS : (state.persistent.mods[gameId] ?? EMPTY_MODS),
  );
  return useMemo(() => Object.values(mods).filter((mod) => mod.state === "installed"), [mods]);
}

/** Tout ce que l'Accueil affiche, lu depuis le moteur. */
export function useHomeData() {
  const { api } = useMainContext();
  const gameId = useSelector(activeGameId);
  const profile = useSelector(activeProfile);
  const title = useSelector((state: IState) =>
    gameId === undefined ? undefined : gameName(state, gameId),
  );
  const allMods = useSelector((state: IState) =>
    gameId === undefined ? EMPTY_MODS : (state.persistent.mods[gameId] ?? EMPTY_MODS),
  );
  const installed = useInstalledMods(gameId);
  const enabledCount = installed.filter((mod) => profile?.modState?.[mod.id]?.enabled).length;

  // À faire
  const updates = useMemo(() => installed.filter((mod) => modHasUpdate(mod)), [installed]);
  const conflictIds = useSelector(
    (state: IState) =>
      (state.session as unknown as { dependencies?: { unsolvedConflictMods?: string[] } })
        .dependencies?.unsolvedConflictMods,
  );
  const conflicts = useMemo(
    () => (conflictIds ?? []).map((id) => allMods[id]).filter((mod): mod is IMod => !!mod),
    [conflictIds, allMods],
  );
  const collections = useMemo<IHomeCollection[]>(
    () =>
      installed
        .filter((mod) => mod.type === "collection")
        .map((collection) => ({
          id: collection.id,
          name: modLabel(collection),
          missing: (collection.rules ?? []).filter(
            (rule) =>
              isRequiredRule(rule as Parameters<typeof isRequiredRule>[0]) &&
              (rule as { ignored?: boolean }).ignored !== true &&
              findModByRef(rule.reference, allMods) === undefined,
          ).length,
        }))
        .filter((collection) => collection.missing > 0),
    [installed, allMods],
  );

  // Avant de jouer
  const deploy = useDeployMods();
  const autoSort = useSelector(
    (state: IState) =>
      (state.settings as unknown as { plugins?: { autoSort?: boolean } }).plugins?.autoSort !==
      false,
  );
  const sortPending = useSelector(
    (state: IState) =>
      profile !== undefined &&
      !!(
        state.persistent as unknown as {
          transactions?: { pendingPluginSort?: Record<string, unknown> };
        }
      ).transactions?.pendingPluginSort?.[profile.id],
  );
  const gamePath = useSelector((state: IState) =>
    gameId === undefined ? undefined : discoveryByGame(state, gameId)?.path,
  );

  const [scriptExtender, setScriptExtender] = useState<
    { skse: boolean; addressLibrary: boolean } | undefined
  >();
  useEffect(() => {
    setScriptExtender(undefined);
    if (gamePath === undefined || gameId !== "skyrimse") {
      return;
    }
    let live = true;
    const plugins = path.join(gamePath, "Data", "SKSE", "Plugins");
    void Promise.all([
      exists(path.join(gamePath, "skse64_loader.exe")),
      readdir(plugins)
        .then((names) => names.some((n) => /^version(lib)?-.*\.bin$/i.test(n)))
        .catch(() => false),
    ]).then(([skse, addressLibrary]) => {
      if (live) {
        setScriptExtender({ skse, addressLibrary });
      }
    });
    return () => {
      live = false;
    };
  }, [gamePath, gameId]);

  const bottle = useBottle();
  const clones = useCloneStats();

  // Activité récente : la pile d'historique des mods, la plus récente d'abord
  const historyEvents = useSelector(
    (state: IState) =>
      (
        state.persistent as unknown as {
          history?: { historyStacks?: Record<string, IHistoryEvent[]> };
        }
      ).history?.historyStacks?.mods,
  );
  // La phrase de chaque événement vient de la pile d'historique (api.translate) : sans la langue
  // en dépendance, elle restait figée dans la langue du premier rendu.
  const { i18n } = useTranslation();
  const language = i18n.language;
  const activity = useMemo<IHomeActivity[]>(() => {
    const stacks = local<Record<string, IHistoryStack>>("history-stacks", {});
    const stack = stacks.mods;
    if (stack === undefined || historyEvents === undefined) {
      return [];
    }
    return (
      [...historyEvents]
        // le lancement d'un déploiement double toujours sa fin : seule la fin est montrée
        .filter((event) => event.gameId === gameId && event.type !== "will-deploy")
        .reverse()
        .slice(0, 3)
        .map((event) => {
          const canRevert = !event.reverted && stack.canRevert(event) === "yes";
          return {
            stackId: "mods",
            event,
            label: stack.describe(event),
            revert: canRevert
              ? { label: stack.describeRevert(event), run: () => stack.revert(event) }
              : undefined,
          };
        })
    );
  }, [historyEvents, gameId, language]);

  // Time Machine
  const [snapshots, setSnapshots] = useState<ISnapshot[] | undefined>();
  useEffect(() => {
    let live = true;
    const load = () =>
      void previousSnapshots(api)
        .then((list) => live && setSnapshots(list))
        .catch(() => live && setSnapshots([]));
    load();
    api.events.on(CHANGED_EVENT, load);
    return () => {
      live = false;
      api.events.removeListener(CHANGED_EVENT, load);
    };
  }, [api, gameId]);

  // Téléchargements en cours
  const files = useSelector((state: IState) => state.persistent.downloads.files);
  const speed = useSelector(
    (state: IState) => (state.persistent.downloads as unknown as { speed?: number }).speed ?? 0,
  );
  const downloads = useMemo<IHomeDownload[]>(
    () =>
      Object.entries(files ?? {})
        .filter(
          ([, dl]) =>
            (dl.state === "started" || dl.state === "paused" || dl.state === "init") &&
            (gameId === undefined || (dl.game ?? []).includes(gameId)),
        )
        .map(([id, dl]) => ({
          id,
          name:
            (dl.modInfo?.name as string | undefined) ?? (dl.localPath as string | undefined) ?? id,
          percent: dl.size ? Math.round(((dl.received ?? 0) / dl.size) * 100) : 0,
          state: dl.state,
          received: dl.received ?? 0,
          size: dl.size ?? 0,
        })),
    [files, gameId],
  );

  return {
    api,
    gameId,
    gameTitle: title,
    profileName: profile?.name,
    installedCount: installed.length,
    enabledCount,
    updates,
    conflicts,
    collections,
    deploy,
    autoSort,
    sortPending,
    scriptExtender,
    bottle,
    clones,
    activity,
    snapshots,
    downloads,
    speed,
  };
}
