/**
 * mORTEX : la recherche des patchs FOMOD devenus utiles sur les mods actifs, et leur ajout. Le
 * ModuleConfig.xml est lu dans l'archive téléchargée (bsdtar, puis unar), et gardé par archive
 * dans le dossier de la Time Machine. L'ajout réinstalle le mod avec ses choix d'origine plus
 * les options cochées, après un point Time Machine.
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";

import { downloadPathForGame } from "@/extensions/download_management/selectors";
import {
  nativePlugins,
  pluginPath,
} from "@/extensions/gamebryo_plugin_management/util/gameSupport";
import { decode } from "@/extensions/installer_fomod_shared/utils/reconcileChoices";
import { takeSnapshot, timeMachineContext } from "@/extensions/time_machine/timeMachineApi";
import { log } from "@/logging";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { unarPath } from "@/util/macos/unarFallback";
import { activeProfile } from "@/util/selectors";

import { activePlugins } from "../files/fileIndex";
import { filesContext } from "../files/filesApi";
import { modLabel } from "../useHomeData";
import {
  addChoices,
  findPatches,
  type IChoiceStep,
  type IPatchOption,
  missingChoices,
} from "./patches";

export interface IModPatches {
  modId: string;
  name: string;
  archiveId: string;
  options: IPatchOption[];
}

export interface IPatchState {
  mods: IModPatches[];
  /** mod en cours de réinstallation */
  applying?: string;
}

const IGNORED_KEY = "mortex.fomodIgnored";

let state: IPatchState = { mods: [] };
let found: IModPatches[] = [];
let running = false;
let again = false;
/** une recherche lancée avant un changement de jeu ne publie plus rien */
let generation = 0;
const listeners = new Set<(s: IPatchState) => void>();
const publish = (patch: Partial<IPatchState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
};

export function subscribePatches(listener: (s: IPatchState) => void): () => void {
  listeners.add(listener);
  listener(state);
  return () => {
    listeners.delete(listener);
  };
}

export const patchState = (): IPatchState => state;

export const patchKey = (modId: string, o: IPatchOption) =>
  JSON.stringify([modId, o.step, o.group, o.name]);

function ignored(): Set<string> {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(IGNORED_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

function show(): void {
  const skip = ignored();
  publish({
    mods: found
      .map((m) => ({ ...m, options: m.options.filter((o) => !skip.has(patchKey(m.modId, o))) }))
      .filter((m) => m.options.length > 0),
  });
}

/** ne plus proposer ces options */
export function ignorePatches(keys: string[]): void {
  window.localStorage.setItem(IGNORED_KEY, JSON.stringify([...new Set([...ignored(), ...keys])]));
  show();
}

/** autre jeu ou autre profil : rien à proposer tant qu'on n'a pas relu */
export function resetPatches(): void {
  generation++;
  found = [];
  show();
}

const run = (cmd: string, args: string[]) =>
  new Promise<Buffer>((resolve) =>
    execFile(cmd, args, { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 }, (err, out) =>
      resolve(err ? Buffer.alloc(0) : out),
    ),
  );

async function extractConfig(archive: string): Promise<Buffer> {
  const pattern = "*[Ff][Oo][Mm][Oo][Dd]/[Mm]odule[Cc]onfig.[Xx][Mm][Ll]";
  const direct = await run("/usr/bin/bsdtar", ["-xOf", archive, pattern]);
  const unar = unarPath();
  if (direct.length > 0 || unar === undefined) return direct;
  const dir = await mkdtemp(path.join(tmpdir(), "mortex-fomod-"));
  try {
    await run(unar, ["-q", "-f", "-o", dir, archive, "*oduleConfig.xml"]);
    const files = await readdir(dir, { recursive: true });
    const config = files.find((f) => path.basename(f).toLowerCase() === "moduleconfig.xml");
    return config !== undefined ? await readFile(path.join(dir, config)) : direct;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function configXml(api: IExtensionApi, archiveId: string, archive: string) {
  const tm = timeMachineContext(api);
  const cached =
    tm !== undefined ? path.join(tm.root, "fomod-configs", `${archiveId}.xml`) : undefined;
  if (cached !== undefined) {
    const text = await readFile(cached, "utf8").catch(() => undefined);
    if (text !== undefined) return text;
  }
  if (!existsSync(archive)) return undefined;
  const data = await extractConfig(archive);
  if (data.length === 0) return undefined;
  const text = decode(data).replace(/encoding="utf-16"/i, 'encoding="utf-8"');
  if (cached !== undefined) {
    await mkdir(path.dirname(cached), { recursive: true }).catch(() => undefined);
    await writeFile(cached, text).catch(() => undefined);
  }
  return text;
}

export async function scanPatches(api: IExtensionApi): Promise<void> {
  if (running) {
    again = true;
    return;
  }
  running = true;
  const mine = generation;
  try {
    const result = await collect(api);
    if (mine === generation) {
      found = result;
      show();
    }
  } catch (err) {
    log("warn", "recherche des patchs FOMOD abandonnée", {
      error: err instanceof Error ? err.message : JSON.stringify(err),
    });
  } finally {
    running = false;
    if (again) {
      again = false;
      void scanPatches(api);
    }
  }
}

async function collect(api: IExtensionApi): Promise<IModPatches[]> {
  const ctx = filesContext(api);
  const st: IState = api.getState();
  const profile = activeProfile(st);
  if (ctx === undefined || profile === undefined) return [];
  const active = new Set(
    (
      await activePlugins(
        path.join(pluginPath(ctx.gameId), "plugins.txt"),
        nativePlugins(ctx.gameId),
        path.join(ctx.gamePath, "Skyrim.ccc"),
      )
    ).map((p) => p.toLowerCase()),
  );
  const world = {
    isActive: (f: string) => active.has(f),
    isPresent: (f: string) => existsSync(path.join(ctx.dataPath, f)),
  };
  const downloads = st.persistent.downloads?.files ?? {};
  const dlPath = downloadPathForGame(st, ctx.gameId);
  const out: IModPatches[] = [];
  for (const mod of Object.values(st.persistent.mods[ctx.gameId] ?? {})) {
    const choices = mod.attributes?.installerChoices;
    const download = mod.archiveId !== undefined ? downloads[mod.archiveId] : undefined;
    if (
      profile.modState?.[mod.id]?.enabled !== true ||
      choices?.type !== "fomod" ||
      download?.state !== "finished" ||
      download.localPath === undefined
    ) {
      continue;
    }
    try {
      const xml = await configXml(api, mod.archiveId!, path.join(dlPath, download.localPath));
      if (xml === undefined) continue;
      const options = await findPatches(xml, choices.options as IChoiceStep[], world);
      if (options.length > 0) {
        out.push({ modId: mod.id, name: modLabel(mod), archiveId: mod.archiveId!, options });
      }
    } catch (err) {
      log("warn", "installateur FOMOD illisible", {
        mod: mod.id,
        error: err instanceof Error ? err.message : JSON.stringify(err),
      });
    }
  }
  return out;
}

/** réinstalle chaque mod avec ses choix d'origine plus les options retenues */
export async function applyPatches(
  api: IExtensionApi,
  picks: IModPatches[],
  noSnapshot: string,
  notApplied: (mod: string) => string,
): Promise<number> {
  if ((await takeSnapshot(api, "deploy")) === undefined) throw new Error(noSnapshot);
  let added = 0;
  try {
    for (const pick of picks) {
      const ctx = filesContext(api);
      const st: IState = api.getState();
      const mod = ctx !== undefined ? st.persistent.mods[ctx.gameId]?.[pick.modId] : undefined;
      const choices = mod?.attributes?.installerChoices;
      if (choices === undefined) continue;
      publish({ applying: pick.name });
      await new Promise<void>((resolve, reject) =>
        api.events.emit(
          "start-install-download",
          pick.archiveId,
          {
            choices: {
              type: "fomod",
              options: addChoices(choices.options as IChoiceStep[], pick.options),
            },
            unattended: true,
          },
          (err: Error | null) => (err ? reject(err) : resolve()),
        ),
      );
      // ne rien annoncer sans l'avoir relu dans le mod réinstallé
      const after = api.getState().persistent.mods[ctx!.gameId]?.[pick.modId]?.attributes;
      const missing = missingChoices(
        (after?.installerChoices?.options ?? []) as IChoiceStep[],
        pick.options,
      );
      if (missing.length > 0) throw new Error(notApplied(pick.name));
      added += pick.options.length;
    }
  } finally {
    publish({ applying: undefined });
    void scanPatches(api);
  }
  return added;
}
