/**
 * mORTEX : version du jeu protégée, côté appli.
 *
 *  - Avant JOUER et à l'ouverture : si SkyrimSE.exe n'est aucune des versions gardées, la feuille
 *    « Steam a mis Skyrim à jour » dit ce qui ne se chargera plus et propose la copie gardée.
 *  - Après une partie de plus de 5 minutes sans plantage, la version en place est gardée.
 *  - « Remettre » garde d'abord la version en place (on peut y revenir), remet les fichiers qui
 *    diffèrent, puis, si on l'a coché, passe Steam en « mise à jour au lancement seulement ».
 *
 * Sans la couche de l'interface (personne pour afficher les feuilles), JOUER n'attend rien.
 */
import { execFile } from "node:child_process";
import { readdir, stat } from "node:fs/promises";
import * as path from "node:path";

import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import { getGame } from "@/extensions/gamemode_management/util/getGame";
import { getManifest } from "@/extensions/mod_management/util/activationStore";
import { readCrashes } from "@/extensions/mortex_crashes/crashStore";
import { timeMachineContext } from "@/extensions/time_machine/timeMachineApi";
import { log } from "@/logging";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { bottleForPath, hostToWinPath, wineCommand, wineEnv } from "@/util/macos/bottlesCore";
import { activeGameId } from "@/util/selectors";

import { SAVE_SCRIPT_GAMES } from "../saves/saveIndex";
import { judgeFor, packVersion, readPe } from "../skse";
import {
  deleteVersion,
  filesToRestore,
  type IGameNow,
  type IKeptVersion,
  type IRestoreFile,
  keepVersion,
  listVersions,
  readGameNow,
  readVersionsState,
  restoreVersion,
  setSteamAutoUpdate,
  writeVersionsState,
} from "./gameVersions";

export const VERSIONS_CHANGED_EVENT = "mortex-game-versions-changed";
/** durée d'une partie réussie */
export const GOOD_PLAY_MS = 5 * 60 * 1000;

export interface IVersionContext {
  gameId: string;
  gamePath: string;
  /** `<bouteille>/mortex-time-machine/<jeu>` */
  root: string;
}

export function versionContext(api: IExtensionApi): IVersionContext | undefined {
  const state: IState = api.getState();
  const gameId = activeGameId(state);
  if (gameId === undefined || !SAVE_SCRIPT_GAMES.has(gameId)) return undefined;
  const gamePath = discoveryByGame(state, gameId)?.path;
  const tm = timeMachineContext(api);
  if (gamePath === undefined || tm === undefined) return undefined;
  return { gameId, gamePath, root: tm.root };
}

/** fichiers déployés par mORTEX, chemins absolus en minuscules, tous types de mods */
async function deployedFiles(api: IExtensionApi, ctx: IVersionContext): Promise<Set<string>> {
  const game = getGame(ctx.gameId);
  const out = new Set<string>();
  const types = ["", ...(game?.modTypes ?? []).map((m) => m.typeId)];
  for (const typeId of types) {
    const manifest = await getManifest(api, typeId, ctx.gameId).catch(() => undefined);
    if (manifest === undefined) continue;
    const target =
      manifest.targetPath ??
      (typeId === ""
        ? path.join(ctx.gamePath, "Data")
        : game?.modTypes?.find((m) => m.typeId === typeId)?.getPath(game));
    if (target === undefined) continue;
    for (const f of manifest.files) out.add(path.join(target, f.relPath).toLowerCase());
  }
  return out;
}

// ---- DLL SKSE selon la version du jeu

export interface IDllStats {
  total: number;
  loads: number;
  /** SKSE gardé ou en place se lance sur cette version */
  skseRuns: boolean;
  addressLibrary: boolean;
}

const parts = (v: string) => [...v.split(".").map(Number), 0, 0, 0, 0].slice(0, 4);
const exists = (p: string) =>
  stat(p).then(
    () => true,
    () => false,
  );

/** combien de DLL de Data/SKSE/Plugins se chargeraient avec chaque version */
export async function dllStats(
  gamePath: string,
  versions: Array<{ version: string; skse?: string; skseTarget?: string }>,
): Promise<IDllStats[]> {
  const dir = path.join(gamePath, "Data", "SKSE", "Plugins");
  const names = (await readdir(dir).catch(() => [] as string[])).filter((n) => /\.dll$/i.test(n));
  const pes = await Promise.all(names.map((n) => readPe(path.join(dir, n)).catch(() => undefined)));
  return Promise.all(
    versions.map(async (v) => {
      const g = parts(v.version);
      const runtime = packVersion(g);
      const addressLibrary =
        (await exists(path.join(dir, `versionlib-${g[0]}-${g[1]}-${g[2]}-0.bin`))) ||
        (runtime < packVersion([1, 6, 0, 0]) &&
          (await exists(path.join(dir, `version-${g[0]}-${g[1]}-${g[2]}-0.bin`))));
      const rt = {
        gameVersion: g,
        runtime,
        skse: v.skse !== undefined ? parts(v.skse) : undefined,
        addressLibrary,
      };
      const loads = names.filter((n, i) => judgeFor(n, pes[i], rt).loads).length;
      return {
        total: names.length,
        loads,
        skseRuns: v.skseTarget === undefined || v.skseTarget === v.version,
        addressLibrary,
      };
    }),
  );
}

// ---- Steam dans la bouteille

const run = (exe: string, args: string[], env: NodeJS.ProcessEnv, timeout = 30000) =>
  new Promise<string>((resolve) =>
    execFile(exe, args, { env: wineEnv(env), timeout }, (_err, out) => resolve(String(out ?? ""))),
  );

export async function steamRunning(gamePath: string): Promise<boolean> {
  const bottle = bottleForPath(gamePath);
  if (bottle === undefined) return false;
  const cmd = wineCommand(bottle, ["tasklist"]);
  return /\bsteam\.exe\b/i.test(await run(cmd.executable, cmd.args, cmd.env ?? {}));
}

/** quitte Steam dans la bouteille (« steam.exe -shutdown ») et attend qu'il soit fermé */
async function quitSteam(gamePath: string, manifest: string): Promise<boolean> {
  const bottle = bottleForPath(gamePath);
  if (bottle === undefined) return false;
  const steamExe = path.join(path.dirname(path.dirname(manifest)), "steam.exe");
  const cmd = wineCommand(bottle, [hostToWinPath(bottle, steamExe), "-shutdown"]);
  void run(cmd.executable, cmd.args, cmd.env ?? {}, 60000);
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    if (!(await steamRunning(gamePath))) return true;
  }
  return false;
}

/** change le réglage de Steam, en le quittant d'abord s'il est ouvert */
export async function changeSteamAutoUpdate(
  gamePath: string,
  manifest: string,
  mode: "always" | "launch",
): Promise<void> {
  if ((await steamRunning(gamePath)) && !(await quitSteam(gamePath, manifest))) {
    throw new Error("Steam ne s'est pas fermé dans la bouteille");
  }
  await setSteamAutoUpdate(manifest, mode);
}

// ---- feuilles

export interface IUpdatedRequest {
  now: IGameNow;
  /** copie proposée : la dernière qui a marché */
  kept: IKeptVersion;
  stats: { now: IDllStats; kept: IDllStats };
  /** depuis JOUER : « Jouer quand même » lance le jeu */
  fromPlay: boolean;
  resolve: (choice: "play" | "restore" | "later") => void;
}

export interface IRestoreRequest {
  now: IGameNow;
  kept: IKeptVersion;
  files: IRestoreFile[];
  resolve: (choice: { restore: boolean; steamLaunchOnly: boolean }) => void;
}

interface IGuardState {
  updated?: IUpdatedRequest;
  restore?: IRestoreRequest;
}

type Listener = (state: IGuardState) => void;
let guard: IGuardState = {};
let api: IExtensionApi | undefined;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((l) => l(guard));
const set = (patch: IGuardState) => {
  guard = { ...guard, ...patch };
  notify();
};

export function subscribeVersionGuard(owner: IExtensionApi, listener: Listener): () => void {
  api = owner;
  listeners.add(listener);
  listener(guard);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) api = undefined;
  };
}

const changed = () => window.dispatchEvent(new Event(VERSIONS_CHANGED_EVENT));

/** la version en place n'est aucune des copies, et on n'a pas dit « Jouer quand même » pour elle */
async function updateToReport(ctx: IVersionContext) {
  const versions = await listVersions(ctx.root);
  if (versions.length === 0) return undefined;
  const now = await readGameNow(ctx.gamePath);
  if (now.exeSha === undefined || now.version === undefined) return undefined;
  if (versions.some((v) => v.exeSha === now.exeSha)) return undefined;
  if ((await readVersionsState(ctx.root)).acceptedSha === now.exeSha) return undefined;
  return { now, kept: versions[0] };
}

let checking = false;

/**
 * Vérifie la version du jeu. Vrai si l'on peut lancer le jeu (rien à signaler, « Jouer quand
 * même », ou version remise) ; faux si l'utilisateur a choisi d'attendre ou d'annuler.
 */
export async function checkGameVersion(owner: IExtensionApi, fromPlay: boolean): Promise<boolean> {
  if (listeners.size === 0 || checking) return true;
  const ctx = versionContext(owner);
  if (ctx === undefined) return true;
  checking = true;
  try {
    const found = await updateToReport(ctx).catch((err) => {
      log("warn", "version du jeu illisible", {
        error: err instanceof Error ? err.message : JSON.stringify(err),
      });
      return undefined;
    });
    if (found === undefined) return true;
    const [nowStats, keptStats] = await dllStats(ctx.gamePath, [
      { version: found.now.version!, skse: found.now.skse, skseTarget: found.now.skseTarget },
      found.kept,
    ]);
    const choice = await new Promise<"play" | "restore" | "later">((resolve) =>
      set({
        updated: {
          ...found,
          stats: { now: nowStats, kept: keptStats },
          fromPlay,
          resolve: (c) => {
            set({ updated: undefined });
            resolve(c);
          },
        },
      }),
    );
    if (choice === "play") {
      await writeVersionsState(ctx.root, { acceptedSha: found.now.exeSha });
      return true;
    }
    if (choice === "later") return false;
    return (await askRestore(owner, found.kept.id)) && fromPlay;
  } finally {
    checking = false;
  }
}

/** feuille « Remettre Skyrim … ? » ; vrai si la version a été remise */
export async function askRestore(owner: IExtensionApi, id: string): Promise<boolean> {
  const ctx = versionContext(owner);
  if (ctx === undefined || listeners.size === 0) return false;
  const kept = (await listVersions(ctx.root)).find((v) => v.id === id);
  if (kept === undefined) return false;
  const now = await readGameNow(ctx.gamePath);
  const files = await filesToRestore(ctx.root, kept, ctx.gamePath);
  const choice = await new Promise<{ restore: boolean; steamLaunchOnly: boolean }>((resolve) =>
    set({
      restore: {
        now,
        kept,
        files,
        resolve: (c) => {
          set({ restore: undefined });
          resolve(c);
        },
      },
    }),
  );
  if (!choice.restore) return false;
  await performRestore(owner, kept.id, choice.steamLaunchOnly);
  return true;
}

/** remet une version : garde d'abord celle en place, puis Steam si demandé */
export async function performRestore(
  owner: IExtensionApi,
  id: string,
  steamLaunchOnly: boolean,
): Promise<{ files: number; steam?: "launch" | "failed" }> {
  const ctx = versionContext(owner);
  if (ctx === undefined) throw new Error("aucun jeu dont on garde les versions");
  const kept = (await listVersions(ctx.root)).find((v) => v.id === id);
  if (kept === undefined) throw new Error(`aucune version gardée « ${id} »`);
  const t = owner.translate;
  try {
    await keepVersion(ctx.root, ctx.gamePath, await deployedFiles(owner, ctx), "restore");
    const files = await restoreVersion(ctx.root, kept, ctx.gamePath);
    let steam: "launch" | "failed" | undefined;
    const now = await readGameNow(ctx.gamePath);
    if (steamLaunchOnly && now.manifest !== undefined && now.autoUpdate !== "launch") {
      steam = await changeSteamAutoUpdate(ctx.gamePath, now.manifest, "launch").then(
        () => "launch" as const,
        (err) => {
          log("warn", "réglage de Steam non changé", {
            error: err instanceof Error ? err.message : JSON.stringify(err),
          });
          return "failed" as const;
        },
      );
    }
    owner.sendNotification?.({
      type: steam === "failed" ? "warning" : "success",
      title: t("Skyrim {{version}} is back", { version: kept.version }),
      message:
        steam === "failed"
          ? t("Steam could not be closed in the bottle: its update setting has not changed.")
          : t("{{count}} files put back. The previous version is kept in the Time Machine.", {
              count: files.length,
            }),
      displayMS: 6000,
    });
    return { files: files.length, steam };
  } catch (err) {
    owner.showErrorNotification?.(t("Could not put the game version back"), err, {
      allowReport: false,
    });
    throw err;
  } finally {
    changed();
  }
}

/** « Garder la version en place » */
export async function keepCurrent(owner: IExtensionApi): Promise<IKeptVersion | undefined> {
  const ctx = versionContext(owner);
  if (ctx === undefined) return undefined;
  try {
    return (await keepVersion(ctx.root, ctx.gamePath, await deployedFiles(owner, ctx), "manual"))
      ?.version;
  } finally {
    changed();
  }
}

export async function removeKept(owner: IExtensionApi, id: string): Promise<void> {
  const ctx = versionContext(owner);
  if (ctx === undefined) return;
  await deleteVersion(ctx.root, id);
  changed();
}

// ---- copie automatique après une partie réussie

/** un plantage depuis `since` : sKYCRASH, ou un journal de Crash Logger plus récent */
async function crashedSince(owner: IExtensionApi, since: number): Promise<boolean> {
  const crashes = await readCrashes().catch(() => undefined);
  if (crashes?.events.some(({ event }) => Date.parse(event.crash_time) >= since)) return true;
  const saves = Object.values(
    ((owner.getState().session as any).saves?.saves ?? {}) as Record<string, { filePath: string }>,
  );
  if (saves[0] === undefined) return false;
  const skseDir = path.join(path.dirname(path.dirname(saves[0].filePath)), "SKSE");
  for (const name of await readdir(skseDir).catch(() => [] as string[])) {
    if (!/^crash.*\.log$/i.test(name)) continue;
    const st = await stat(path.join(skseDir, name)).catch(() => undefined);
    if (st !== undefined && st.mtimeMs >= since) return true;
  }
  return false;
}

/** à appeler quand une partie lancée par mORTEX se termine */
export async function onPlayEnded(owner: IExtensionApi, started: number): Promise<void> {
  if (Date.now() - started < GOOD_PLAY_MS) return;
  const ctx = versionContext(owner);
  if (ctx === undefined) return;
  // les journaux de plantage arrivent quelques secondes après la fin du jeu
  await new Promise((r) => setTimeout(r, 15000));
  if (await crashedSince(owner, started)) {
    log("info", "partie terminée par un plantage : version du jeu non gardée");
    return;
  }
  const kept = await keepVersion(
    ctx.root,
    ctx.gamePath,
    await deployedFiles(owner, ctx),
    "auto",
  ).catch((err) => {
    log("warn", "version du jeu non gardée", {
      error: err instanceof Error ? err.message : JSON.stringify(err),
    });
    return undefined;
  });
  if (kept !== undefined) {
    log("info", "version du jeu gardée après une partie", {
      version: kept.version.version,
      created: kept.created,
    });
    changed();
  }
}

export const guardApi = () => api;
