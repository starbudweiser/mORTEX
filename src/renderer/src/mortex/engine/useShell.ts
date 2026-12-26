/**
 * Ce dont la coque mORTEX a besoin du moteur : pages enregistrées, page ouverte, jeux gérés,
 * compteurs, compte Nexus, déploiement et lancement du jeu. Seul endroit à réajuster si Vortex
 * change ces mécanismes.
 */
import { MortexGameId } from "@mortex/shared";
import { useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";

import { setOpenMainPage } from "@/actions";
import { useMainContext, usePagesContext } from "@/contexts";
import { useDeployMods } from "@/extensions/mod_management/hooks/useDeployMods.hook";
import {
  isLoggedIn as isLoggedInSelector,
  isPremium as isPremiumSelector,
} from "@/extensions/nexus_integration/selectors";
import type { IMainPage } from "@/types/IMainPage";
import type { IState } from "@/types/IState";
import {
  activeGameId,
  activeProfile,
  discovered as discoveredSelector,
  gameProfiles as gameProfilesSelector,
  knownGames as knownGamesSelector,
  profiles as profilesSelector,
} from "@/util/selectors";
import { useSpineContext } from "@/views/components/Spine/SpineContext";
import { formatGameDisplayName } from "@/views/components/Spine/utils";
import { useToolsContext } from "@/views/layout/menu/context/ToolsContext";

import { checkGameVersion } from "./gameVersions/versionGuard";

export const DOWNLOADS_PAGE = "Downloads";

export interface IShellGame {
  id: string;
  name: string;
}

/** Navigation : pages du jeu et de l'application, page ouverte, changement de page et de jeu. */
export function useNavigation() {
  const dispatch = useDispatch();
  const { mainPage } = usePagesContext();
  const { selection, homePages, gamePages, selectDownloads, selectGame, selectGlobalPage } =
    useSpineContext();
  const knownGames = useSelector(knownGamesSelector);
  const discovered = useSelector(discoveredSelector);
  const profiles = useSelector(profilesSelector);
  const gameId = useSelector(activeGameId);
  const profile = useSelector(activeProfile);

  const games = useMemo<IShellGame[]>(() => {
    const withProfile = new Set(Object.values(profiles).map((p) => p.gameId));
    return knownGames
      .filter(
        (game) =>
          withProfile.has(game.id) &&
          discovered[game.id]?.path !== undefined &&
          discovered[game.id]?.hidden !== true,
      )
      .map((game) => ({ id: game.id, name: formatGameDisplayName(game.name) }));
  }, [knownGames, discovered, profiles]);

  const activeGame = games.find((game) => game.id === gameId);
  const pages: IMainPage[] = useMemo(() => [...gamePages, ...homePages], [gamePages, homePages]);

  return {
    mainPage,
    /** Téléchargements est une sélection à part dans le moteur */
    downloadsOpen: selection.type === "downloads",
    pages,
    gamePages,
    homePages,
    games,
    activeGame,
    profileName: profile?.name,
    openPage: (id: string) =>
      id === DOWNLOADS_PAGE ? selectDownloads(gameId) : dispatch(setOpenMainPage(id, false)),
    openGlobalPage: (id: string) => selectGlobalPage(id),
    switchGame: (id: string) => selectGame(MortexGameId(id)),
  };
}

/** Compteurs de la barre latérale et de la barre d'état. */
const downloadCounts = new WeakMap<object, Map<string, { archives: number; active: number }>>();

/** archives du jeu et téléchargements en cours, comptés une fois par état */
function countDownloads(
  files: Record<string, { game?: string[]; state?: string }> | undefined,
  gameId: string | undefined,
) {
  if (files === undefined) return { archives: 0, active: 0 };
  let byGame = downloadCounts.get(files);
  if (byGame === undefined) downloadCounts.set(files, (byGame = new Map()));
  let counts = byGame.get(gameId ?? "");
  if (counts === undefined) {
    counts = { archives: 0, active: 0 };
    for (const dl of Object.values(files)) {
      if (gameId !== undefined && (dl?.game ?? []).includes(gameId)) counts.archives++;
      if (dl?.state === "started" || dl?.state === "paused") counts.active++;
    }
    byGame.set(gameId ?? "", counts);
  }
  return counts;
}

export function useCounts() {
  const gameId = useSelector(activeGameId);
  const profile = useSelector(activeProfile);
  const mods = useSelector((state: IState) =>
    gameId === undefined ? undefined : state.persistent.mods[gameId],
  );
  const archives = useSelector(
    (state: IState) => countDownloads(state.persistent.downloads?.files, gameId).archives,
  );
  const activeDownloads = useSelector(
    (state: IState) => countDownloads(state.persistent.downloads?.files, gameId).active,
  );
  const collectionsCount = useSelector((state: IState) =>
    gameId === undefined
      ? 0
      : Object.values(state.persistent.mods[gameId] ?? {}).filter(
          (mod) => mod?.type === "collection" && mod.state === "installed",
        ).length,
  );
  const plugins = useSelector(
    (state: IState) =>
      Object.keys(
        (state.session as unknown as { plugins?: { pluginList?: object } }).plugins?.pluginList ??
          {},
      ).length,
  );
  const profileCount = useSelector((state: IState) => gameProfilesSelector(state).length);
  const saves = useSelector(
    (state: IState) =>
      Object.keys((state.session as unknown as { saves?: { saves?: object } }).saves?.saves ?? {})
        .length,
  );
  return useMemo(() => {
    const installedMods = Object.values(mods ?? {}).filter((mod) => mod?.state === "installed");
    return {
      installed: installedMods.length,
      enabled: installedMods.filter((mod) => profile?.modState?.[mod.id]?.enabled).length,
      collections: collectionsCount,
      plugins,
      profiles: profileCount,
      saves,
      archives,
      activeDownloads,
    };
  }, [mods, archives, activeDownloads, profile, collectionsCount, plugins, profileCount, saves]);
}

/** Compte Nexus Mods. */
export function useNexusAccount() {
  return {
    loggedIn: useSelector(isLoggedInSelector),
    premium: useSelector(isPremiumSelector),
  };
}

/** Déploiement (réexporté pour que les pages mORTEX ne lisent pas Vortex directement). */
export const useDeployment = useDeployMods;

/** Lancement du jeu : à utiliser sous le ToolsProvider du moteur. */
export function usePlay() {
  const tools = useToolsContext();
  const { api } = useMainContext();
  const { isDeploying } = useDeployMods();
  const { handlePlay } = tools;
  // avant de lancer : la version du jeu a-t-elle changé depuis la dernière partie réussie ?
  const play = useCallback(() => {
    void checkGameVersion(api, true).then((go) => {
      if (go) handlePlay();
    });
  }, [api, handlePlay]);
  return {
    gameName: tools.gameName,
    canPlay:
      tools.gameId !== undefined &&
      !tools.exclusiveRunning &&
      !tools.isPrimaryRunning &&
      !isDeploying &&
      !!tools.primaryStarter,
    running: tools.isPrimaryRunning,
    play,
  };
}
