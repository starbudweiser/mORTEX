/**
 * Les profils du jeu actif, lus dans le moteur, et ce qu'on peut en faire : activer, créer
 * (vide ou copie), dupliquer, renommer, supprimer. Le nombre de plugins activés d'un profil
 * vient de son plugins.txt ; les plugins du jeu de base, toujours actifs, s'y ajoutent.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { generate as shortid } from "shortid";

import { useMainContext } from "@/contexts";
import { setProfile } from "@/extensions/profile_management/actions/profiles";
import { setNextProfile } from "@/extensions/profile_management/actions/settings";
import type { IProfile } from "@/extensions/profile_management/types/IProfile";
import { profilePath, removeProfile } from "@/extensions/profile_management/util/manage";
import type { IState } from "@/types/IState";
import * as fs from "@/util/fs";
import { activeGameId } from "@/util/selectors";

import { usePlays } from "./usePlays";

export interface IProfileCard {
  id: string;
  name: string;
  active: boolean;
  mods: number;
  plugins: number | undefined;
  lastPlayed: number | undefined;
  lastActivated: number;
}

async function countPlugins(profile: IProfile): Promise<number | undefined> {
  try {
    const text = await readFile(path.join(profilePath(profile), "plugins.txt"), "utf8");
    return text.split(/\r?\n/).filter((line) => line.startsWith("*")).length;
  } catch {
    return undefined;
  }
}

export function useProfiles() {
  const { api } = useMainContext();
  const dispatch = useDispatch();
  const gameId = useSelector(activeGameId);
  const all = useSelector((state: IState) => state.persistent.profiles);
  const activeId = useSelector((state: IState) => state.settings.profiles.activeProfileId);
  const mods = useSelector((state: IState) => state.persistent.mods[gameId]);
  const pluginList = useSelector(
    (state: IState) =>
      (state.session as any).plugins?.pluginList as
        | Record<string, { isNative: boolean }>
        | undefined,
  );
  const plays = usePlays();

  const profiles = useMemo(
    () =>
      Object.values(all ?? {})
        .filter((p) => p.gameId === gameId && p.pendingRemove !== true)
        .sort((a, b) =>
          a.id === activeId ? -1 : b.id === activeId ? 1 : a.name.localeCompare(b.name),
        ),
    [all, gameId, activeId],
  );

  const natives = useMemo(
    () => Object.values(pluginList ?? {}).filter((p) => p.isNative).length,
    [pluginList],
  );

  const [pluginCounts, setPluginCounts] = useState<Record<string, number | undefined>>({});
  useEffect(() => {
    let cancelled = false;
    void Promise.all(profiles.map(async (p) => [p.id, await countPlugins(p)] as const)).then(
      (pairs) => {
        if (!cancelled) setPluginCounts(Object.fromEntries(pairs));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [profiles]);

  const cards = useMemo(
    (): IProfileCard[] =>
      profiles.map((p) => ({
        id: p.id,
        name: p.name,
        active: p.id === activeId,
        mods: Object.entries(p.modState ?? {}).filter(
          ([modId, state]) => state.enabled && mods?.[modId] !== undefined,
        ).length,
        plugins: pluginCounts[p.id] === undefined ? undefined : pluginCounts[p.id]! + natives,
        lastPlayed: plays[p.id],
        lastActivated: p.lastActivated ?? 0,
      })),
    [profiles, activeId, mods, pluginCounts, natives, plays],
  );

  const activate = useCallback((id: string) => dispatch(setNextProfile(id)), [dispatch]);

  const askName = useCallback(
    async (title: string, value: string, actions: string[]) => {
      const result = await api.showDialog(
        "question",
        title,
        { input: [{ id: "name", label: "Name", value }] },
        [
          { label: "Cancel" },
          ...actions.map((label, idx) => ({ label, default: idx === actions.length - 1 })),
        ],
      );
      const name = (result.input?.name ?? "").trim();
      if (result.action === "Cancel" || name === "") return undefined;
      return { action: result.action, name };
    },
    [api],
  );

  const create = useCallback(
    async (copyFrom: IProfile | undefined, name: string) => {
      const profile: IProfile = {
        id: shortid(),
        gameId,
        name,
        modState: copyFrom !== undefined ? { ...copyFrom.modState } : {},
        lastActivated: 0,
      };
      try {
        await fs.ensureDirAsync(profilePath(profile));
        if (copyFrom !== undefined) {
          await fs.ensureDirAsync(profilePath(copyFrom));
          await fs.copyAsync(profilePath(copyFrom), profilePath(profile));
        }
        dispatch(setProfile(profile));
      } catch (err) {
        api.showErrorNotification("Failed to create the profile", err as Error, {
          allowReport: (err as NodeJS.ErrnoException).code !== "EPERM",
        });
      }
    },
    [api, dispatch, gameId],
  );

  const rename = useCallback(
    async (id: string) => {
      const profile = all[id];
      if (profile === undefined) return;
      const answer = await askName("Rename profile", profile.name, ["Rename"]);
      if (answer !== undefined) dispatch(setProfile({ ...profile, name: answer.name }));
    },
    [all, askName, dispatch],
  );

  const remove = useCallback(
    async (id: string) => {
      const profile = all[id];
      if (profile === undefined) return;
      const result = await api.showDialog(
        "question",
        "Delete profile",
        {
          text:
            id === activeId
              ? "“{{name}}” is the active profile. mORTEX will go back to Home with no profile " +
                "active. The profile's mod list and load order are deleted for good."
              : "The mod list and load order of “{{name}}” are deleted for good. Your mods " +
                "themselves stay installed.",
          parameters: { name: profile.name },
        },
        [{ label: "Cancel", default: true }, { label: "Delete" }],
      );
      if (result.action === "Delete") removeProfile(api, id);
    },
    [all, api, activeId],
  );

  return {
    gameId,
    cards,
    profiles: all,
    activeId,
    activate,
    askName,
    create,
    rename,
    remove,
  };
}
