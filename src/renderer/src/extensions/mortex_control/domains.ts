/**
 * mORTEX : commandes de l'API de contrôle par domaine (mods, téléchargements, outils, profils,
 * réglages, Time Machine, plantages, bouteille, ordre et format des plugins). Les commandes
 * qui détruisent ou remplacent quelque chose exigent `confirm: true`.
 */
import { generate as shortid } from "shortid";

import { measureDisk } from "../../mortex/engine/disk/diskUsage";
import { checkState, runCheck } from "../../mortex/engine/files/checkRun";
import { searchFiles } from "../../mortex/engine/files/fileIndex";
import { fileIndex, sourceLabel } from "../../mortex/engine/files/filesApi";
import { runWeight, weightState } from "../../mortex/engine/files/textureWeight";
import { listVersions, readGameNow } from "../../mortex/engine/gameVersions/gameVersions";
import {
  dllStats,
  performRestore,
  versionContext,
} from "../../mortex/engine/gameVersions/versionGuard";
import { collectParts, createReport } from "../../mortex/engine/report/problemReport";
import { modUsage, refreshSaveIndex, SAVE_SCRIPT_GAMES } from "../../mortex/engine/saves/saveIndex";
import type { IExtensionApi } from "../../types/IExtensionContext";
import type { IState } from "../../types/IState";
import * as fs from "../../util/fs";
import { checkBottleHealth } from "../../util/macos/bottleHealth";
import { bottleForPath } from "../../util/macos/bottles";
import StarterInfo from "../../util/StarterInfo";
import { toPromise } from "../../util/util";
import { updatePluginOrder } from "../gamebryo_plugin_management/actions/loadOrder";
import {
  setAutoEnable as setPluginAutoEnable,
  setAutoSortEnabled,
} from "../gamebryo_plugin_management/actions/settings";
import { supportsESL } from "../gamebryo_plugin_management/util/gameSupport";
import { makeSetPluginLight } from "../gamebryo_plugin_management/util/pluginLight";
import { discoveryByGame, gameById } from "../gamemode_management/selectors";
import { modHasUpdate } from "../mod_management/util/mod_has_update/modHasUpdate";
import { readCrashes } from "../mortex_crashes/crashStore";
import { setProfile } from "../profile_management/actions/profiles";
import { activeGameId, activeProfile } from "../profile_management/selectors";
import { profilePath, removeProfile } from "../profile_management/util/manage";
import {
  setAutoDeployment,
  setAutoEnable,
  setAutoInstall,
} from "../settings_interface/actions/automation";
import { previousSnapshots, restoreSnapshot } from "../time_machine/timeMachineApi";

type Args = Record<string, unknown>;

export class DomainError extends Error {}

const str = (args: Args, key: string): string | undefined =>
  typeof args[key] === "string" && (args[key] as string).trim() !== ""
    ? (args[key] as string).trim()
    : undefined;

function need(args: Args, key: string): string {
  const value = str(args, key);
  if (value === undefined) throw new DomainError(`missing argument "${key}"`);
  return value;
}

function confirmed(args: Args, what: string): void {
  if (args.confirm !== true && args.confirm !== "true") {
    throw new DomainError(`${what} cannot be undone from here: pass confirm: true to go ahead`);
  }
}

function ctx(api: IExtensionApi) {
  const state = api.getState() as IState;
  const gameId = activeGameId(state);
  const profile = activeProfile(state);
  if (gameId === undefined || profile === undefined) {
    throw new DomainError("no game is managed yet: open mORTEX and choose a game first");
  }
  return { state, gameId, profile, mods: state.persistent.mods[gameId] ?? {} };
}

const modName = (mod: any): string =>
  mod?.attributes?.customFileName ??
  mod?.attributes?.logicalFileName ??
  mod?.attributes?.name ??
  mod?.id;

function findMod(api: IExtensionApi, query: string) {
  const { mods } = ctx(api);
  if (mods[query] !== undefined) return mods[query];
  const q = query.toLowerCase();
  const hits = Object.values(mods).filter((m) => modName(m).toLowerCase().includes(q));
  const exact = hits.filter((m) => modName(m).toLowerCase() === q);
  if (exact.length === 1) return exact[0];
  if (hits.length === 1) return hits[0];
  throw new DomainError(
    hits.length === 0 ? `no mod matches "${query}"` : `"${query}" matches ${hits.length} mods`,
  );
}

function findProfile(api: IExtensionApi, query: string) {
  const { state, gameId } = ctx(api);
  const list = Object.values(state.persistent.profiles).filter((p) => p.gameId === gameId);
  const match =
    list.find((p) => p.id === query) ??
    list.find((p) => p.name.toLowerCase() === query.toLowerCase());
  if (match === undefined) throw new DomainError(`no profile "${query}" for ${gameId}`);
  return match;
}

function pluginEntries(api: IExtensionApi) {
  const state = api.getState() as any;
  const list: Record<string, { filePath: string; isNative: boolean; deployed?: boolean }> =
    state.session.plugins?.pluginList ?? {};
  const loadOrder: Record<string, { enabled: boolean; loadOrder: number }> = state.loadOrder ?? {};
  return Object.keys(list)
    .filter((id) => !list[id].isNative)
    .sort(
      (a, b) =>
        (loadOrder[a]?.loadOrder ?? 9999) - (loadOrder[b]?.loadOrder ?? 9999) || a.localeCompare(b),
    )
    .map((id) => ({ id, name: list[id].filePath.split(/[\\/]/).pop() ?? id, entry: list[id] }));
}

/** Réglages qu'un agent peut lire et changer, avec l'action qui les écrit. */
const SETTINGS: Record<
  string,
  { read: (s: any) => unknown; write: (v: boolean) => any; help: string }
> = {
  autoDeploy: {
    read: (s) => s.settings.automation?.deploy,
    write: (v) => setAutoDeployment(v),
    help: "deploy automatically after a change",
  },
  autoInstall: {
    read: (s) => s.settings.automation?.install,
    write: (v) => setAutoInstall(v),
    help: "install downloads automatically",
  },
  autoEnable: {
    read: (s) => s.settings.automation?.enable,
    write: (v) => setAutoEnable(v),
    help: "enable mods right after installing them",
  },
  autoSortPlugins: {
    read: (s) => s.settings.plugins?.autoSort,
    write: (v) => setAutoSortEnabled(v),
    help: "sort plugins with LOOT after every deployment",
  },
  autoEnablePlugins: {
    read: (s) => s.settings.plugins?.autoEnable,
    write: (v) => setPluginAutoEnable(v),
    help: "enable new plugins automatically",
  },
};

export const DOMAIN_COMMANDS: Record<string, (api: IExtensionApi, args: Args) => unknown> = {
  // ---- mods
  "mod.remove": async (api, args) => {
    const { gameId } = ctx(api);
    const mod = findMod(api, need(args, "mod"));
    confirmed(args, `Uninstalling ${modName(mod)}`);
    await toPromise((cb) => api.events.emit("remove-mods", gameId, [mod.id], cb, {}));
    return { removed: mod.id, name: modName(mod) };
  },

  "mods.updates": async (api, args) => {
    const { gameId, mods } = ctx(api);
    if (args.check === true || args.check === "true") {
      await api.emitAndAwait("check-mods-version", gameId, mods, false);
    }
    const fresh = ctx(api).mods;
    return Object.values(fresh)
      .filter((mod) => modHasUpdate(mod))
      .map((mod) => ({
        id: mod.id,
        name: modName(mod),
        version: mod.attributes?.version,
        newVersion: mod.attributes?.newestVersion,
        nexusModId: mod.attributes?.modId,
      }));
  },

  "mod.update": (api, args) => {
    const { gameId } = ctx(api);
    const mod = findMod(api, need(args, "mod"));
    const a = mod.attributes ?? {};
    if (!modHasUpdate(mod) || a.newestFileId === undefined) {
      throw new DomainError(
        `${modName(mod)} has no known update (run mods.updates with check: true)`,
      );
    }
    api.events.emit("mod-update", a.downloadGame ?? gameId, a.modId, a.newestFileId, a.source);
    return { updating: mod.id, name: modName(mod), to: a.newestVersion };
  },

  // ---- téléchargements
  downloads: (api) => {
    const files: Record<string, any> = (api.getState() as any).persistent.downloads?.files ?? {};
    return Object.entries(files).map(([id, dl]) => ({
      id,
      name: dl.modInfo?.name ?? dl.localPath ?? id,
      file: dl.localPath,
      state: dl.state,
      games: dl.game,
      size: dl.size,
      percent: dl.size > 0 ? Math.round((100 * (dl.received ?? 0)) / dl.size) : undefined,
      installed: dl.installed !== undefined,
    }));
  },

  "download.install": async (api, args) => {
    const id = need(args, "id");
    const modId = await new Promise<string>((resolve, reject) =>
      api.events.emit("start-install-download", id, undefined, (err: Error | null, mid: string) =>
        err ? reject(err) : resolve(mid),
      ),
    );
    return { installed: modId };
  },

  // ---- outils
  tools: (api) => {
    const { state, gameId } = ctx(api);
    const discovery: any = discoveryByGame(state, gameId);
    const game: any = gameById(state, gameId);
    const stored = game?.supportedTools ?? [];
    const discovered = discovery?.tools ?? {};
    const ids = new Set<string>([...stored.map((t: any) => t.id), ...Object.keys(discovered)]);
    return [...ids].map((id) => {
      const tool = stored.find((t: any) => t.id === id);
      const found = discovered[id];
      return {
        id,
        name: found?.name ?? tool?.name ?? id,
        path: found?.path,
        available: found?.path !== undefined && found?.hidden !== true,
      };
    });
  },

  "tool.run": async (api, args) => {
    const { state, gameId } = ctx(api);
    const id = need(args, "tool");
    const discovery: any = discoveryByGame(state, gameId);
    const game: any = gameById(state, gameId);
    const toolDiscovery = discovery?.tools?.[id];
    const tool = (game?.supportedTools ?? []).find((t: any) => t.id === id);
    if (toolDiscovery?.path === undefined)
      throw new DomainError(`tool "${id}" is not set up (see mortex tools)`);
    const starter = new StarterInfo(game, discovery, tool, toolDiscovery);
    let failure: string | undefined;
    await StarterInfo.run(starter, api, (message: string, details: unknown) => {
      failure = `${message}${typeof details === "string" ? `: ${details}` : ""}`;
    });
    if (failure !== undefined) throw new DomainError(failure);
    return { started: id };
  },

  // ---- profils
  "profile.create": async (api, args) => {
    const { gameId } = ctx(api);
    const name = need(args, "name");
    const fromQuery = str(args, "copyFrom");
    const source = fromQuery === undefined ? undefined : findProfile(api, fromQuery);
    const profile = {
      id: shortid(),
      gameId,
      name,
      modState: source !== undefined ? { ...source.modState } : {},
      lastActivated: 0,
    };
    await fs.ensureDirAsync(profilePath(profile as any));
    if (source !== undefined) {
      await fs.ensureDirAsync(profilePath(source));
      await fs.copyAsync(profilePath(source), profilePath(profile as any));
    }
    api.store.dispatch(setProfile(profile as any));
    return { created: profile.id, name, copiedFrom: source?.name ?? null };
  },

  "profile.rename": (api, args) => {
    const profile = findProfile(api, need(args, "profile"));
    const name = need(args, "name");
    api.store.dispatch(setProfile({ ...profile, name }));
    return { renamed: profile.id, name };
  },

  "profile.delete": (api, args) => {
    const profile = findProfile(api, need(args, "profile"));
    confirmed(args, `Deleting the profile ${profile.name}`);
    const done = removeProfile(api, profile.id);
    // ne rend `false` que sur un refus : rien sur une suppression lancée
    if (done === false)
      throw new DomainError("mORTEX refused to delete it now (a deployment is running?)");
    return { deleted: profile.id, name: profile.name };
  },

  // ---- réglages
  settings: (api) => {
    const state = api.getState();
    return Object.fromEntries(
      Object.entries(SETTINGS).map(([key, def]) => [
        key,
        { value: def.read(state), help: def.help },
      ]),
    );
  },

  "setting.set": (api, args) => {
    const key = need(args, "key");
    const def = SETTINGS[key];
    if (def === undefined)
      throw new DomainError(
        `unknown setting "${key}" (known: ${Object.keys(SETTINGS).join(", ")})`,
      );
    const value = args.value === true || args.value === "true" || args.value === "on";
    api.store.dispatch(def.write(value));
    return { [key]: value };
  },

  // ---- Time Machine
  "snapshot.restore": async (api, args) => {
    ctx(api);
    const id = need(args, "id");
    const list = await previousSnapshots(api);
    const snapshot = list.find((s) => s.id === id);
    if (snapshot === undefined) throw new DomainError(`no restore point "${id}"`);
    if (args.confirm !== true && args.confirm !== "true") {
      throw new DomainError(
        "restoring replaces the current mod list with this point's (a new point is taken first): pass confirm: true",
      );
    }
    await restoreSnapshot(api, snapshot);
    return { restored: id };
  },

  // ---- plantages (sKYCRASH)
  crashes: async (api, args) => {
    ctx(api);
    const snapshot = await readCrashes();
    const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 100);
    return {
      available: snapshot.available,
      crashes: snapshot.events.slice(0, limit).map(({ event, suspects }) => ({
        time: event.crash_time,
        log: event.log_name,
        verdict: event.verdict,
        game: event.game_runtime,
        skse: event.skse_runtime,
        suspects: suspects.slice(0, 6).map((s) => ({
          suspect: s.suspect,
          status: s.status,
          mods: s.candidates.slice(0, 3),
        })),
      })),
    };
  },

  // ---- sauvegardes lues (lecture seule)
  saves: async (api, args) => {
    const { gameId } = ctx(api);
    if (!SAVE_SCRIPT_GAMES.has(gameId))
      throw new DomainError(`savegames are not read for ${gameId}`);
    const index = await refreshSaveIndex(api);
    const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 500);
    const reports = Object.values(index.reports)
      .sort((a, b) => b.created - a.created)
      .slice(0, limit);
    return {
      current: index.current,
      loneCosaves: index.lonely.map((c) => ({ file: c.file, size: c.size })),
      saves: reports.map((r) => ({
        file: r.id,
        character: r.character,
        created: r.created > 0 ? new Date(r.created).toISOString() : undefined,
        state:
          r.contents === undefined
            ? "unread"
            : r.missing.length > 0
              ? "missing-plugins"
              : r.orphans.length > 0
                ? "orphan-scripts"
                : "ready",
        plugins: r.pluginCount,
        missingPlugins: r.missing.map((m) => ({
          plugin: m.name,
          mod: m.provider?.label,
          modEnabled: m.provider?.enabled,
        })),
        scripts: r.scriptCount,
        orphanScripts: r.orphans.length,
        orphanInstances: r.orphanInstances,
        orphanSources: r.groups.map((g) => ({
          mod: g.source?.label,
          kind: g.source?.kind ?? "unknown",
          scripts: g.scripts.length,
          instances: g.instances,
        })),
        skseCosave: r.cosave,
      })),
    };
  },

  "saves.mod": async (api, args) => {
    const { gameId } = ctx(api);
    if (!SAVE_SCRIPT_GAMES.has(gameId))
      throw new DomainError(`savegames are not read for ${gameId}`);
    const mod = findMod(api, need(args, "mod"));
    const usage = await modUsage(api, mod.id, await refreshSaveIndex(api));
    return usage === undefined
      ? { mod: mod.id, usedByCurrentGame: false }
      : {
          mod: mod.id,
          usedByCurrentGame: true,
          character: usage.character,
          savegames: usage.saves,
          last: new Date(usage.last).toISOString(),
          plugins: usage.plugins,
          scriptInstances: usage.instances,
        };
  },

  // ---- fichiers vus par le jeu
  "files.find": async (api, args) => {
    const { gameId } = ctx(api);
    const pending = fileIndex(api);
    if (pending === undefined)
      throw new DomainError(`the Files page is not available for ${gameId}`);
    const query = need(args, "query");
    if (query.trim().length < 2) throw new DomainError("query needs at least 2 characters");
    const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 200);
    const { hits, total } = searchFiles(await pending, query, "all", limit);
    const label = (s: Parameters<typeof sourceLabel>[1]) =>
      sourceLabel(api, s, (k) =>
        k === "Skyrim (base game)" ? "Skyrim (base game)" : "game folder",
      );
    return {
      total,
      files: hits.map((f) => ({
        path: f.path,
        winner: {
          provider: label(f.sources[0]),
          mod: f.sources[0].modId,
          where: f.sources[0].kind === "bsa" ? f.sources[0].archive : "loose",
        },
        overridden: f.sources.slice(1).map((s) => ({
          provider: label(s),
          mod: s.modId,
          where: s.kind === "bsa" ? s.archive : "loose",
        })),
      })),
    };
  },

  "files.check": async (api) => {
    const { gameId } = ctx(api);
    if (fileIndex(api) === undefined) {
      throw new DomainError(`files are not checked for ${gameId}`);
    }
    const s = checkState().finished === undefined ? await runCheck(api) : checkState();
    const mods = api.getState().persistent.mods[gameId] ?? {};
    return {
      running: s.running,
      checkedAt: s.finished !== undefined ? new Date(s.finished).toISOString() : undefined,
      files: s.checked,
      mods: s.mods,
      crash: s.issues.filter((r) => r.issue.level === "crash").length,
      watch: s.issues.filter((r) => r.issue.level === "watch").length,
      issues: s.issues.slice(0, 200).map((r) => ({
        path: r.relPath,
        mod: r.modId,
        modName: mods[r.modId]?.attributes?.name ?? r.modId,
        rule: r.issue.rule,
        level: r.issue.level,
        data: r.issue.data,
      })),
    };
  },

  "textures.weight": async (api) => {
    const { gameId } = ctx(api);
    if (fileIndex(api) === undefined) {
      throw new DomainError(`texture weight is not measured for ${gameId}`);
    }
    const s = weightState().finished === undefined ? await runWeight(api) : weightState();
    const mods = api.getState().persistent.mods[gameId] ?? {};
    return {
      running: s.running,
      textures: s.textures,
      videoMemoryBytes: s.totalBytes,
      macMemoryBytes: s.memory,
      mods: s.mods.slice(0, 20).map((m) => ({
        id: m.modId,
        name: mods[m.modId]?.attributes?.name ?? m.modId,
        textures: m.count,
        textures4kOrMore: m.big,
        bytes: m.bytes,
        format: m.format,
        heaviest: m.top.map((w) => ({
          path: w.path,
          bytes: w.bytes,
          width: w.width,
          height: w.height,
          format: w.format,
        })),
      })),
    };
  },

  "disk.usage": async (api) => {
    ctx(api);
    const u = await measureDisk(api);
    if (u === undefined) throw new DomainError("no staging folder for this game");
    return {
      volume: u.volume,
      freeBytes: u.free,
      enabledModsBytes: u.activeBytes,
      disabledModsBytes: u.disabledBytes,
      downloadsBytes: u.downloadBytes,
      disabledMods: u.mods
        .filter((m) => !m.enabled)
        .map((m) => ({ id: m.id, name: m.name, bytes: m.bytes })),
      orphanDownloads: u.downloads
        .filter((d) => d.kind === "orphan")
        .map((d) => ({ name: d.name, bytes: d.bytes })),
      oldDownloads: u.downloads
        .filter((d) => d.kind === "old")
        .map((d) => ({ name: d.name, bytes: d.bytes, replacedBy: d.replacedBy })),
      biggestMods: u.mods
        .slice(0, 20)
        .map((m) => ({ name: m.name, bytes: m.bytes, enabled: m.enabled })),
    };
  },

  "report.create": async (api, args) => {
    ctx(api);
    const parts = await collectParts(api);
    const withIni = args.ini === true || args.ini === "true";
    const chosen = new Set(
      parts.filter((p) => p.defaultOn || (withIni && p.id === "ini")).map((p) => p.id),
    );
    const res = await createReport(api, parts, chosen);
    return { zip: res.zip, files: res.files, maskedPaths: res.masked, bytes: res.bytes };
  },

  // ---- versions du jeu gardées
  versions: async (api) => {
    const { gameId } = ctx(api);
    const vctx = versionContext(api);
    if (vctx === undefined)
      throw new DomainError(`game versions of ${gameId} are kept only inside a CrossOver bottle`);
    const [now, kept] = await Promise.all([readGameNow(vctx.gamePath), listVersions(vctx.root)]);
    const stats = await dllStats(vctx.gamePath, kept);
    return {
      inPlace: {
        version: now.version,
        exeSha256: now.exeSha,
        skse: now.skse,
        steam: now.steam,
        steamBuild: now.build,
        steamAutoUpdate: now.autoUpdate,
        kept: kept.some((v) => v.exeSha === now.exeSha),
      },
      kept: kept.map((v, i) => ({
        id: v.id,
        version: v.version,
        current: v.exeSha === now.exeSha,
        skse: v.skse,
        steamBuild: v.build,
        reason: v.reason,
        created: new Date(v.created).toISOString(),
        lastGoodGame: v.lastGood !== undefined ? new Date(v.lastGood).toISOString() : undefined,
        goodGames: v.plays,
        files: v.files.length,
        skseDllsLoading: stats[i].loads,
        skseDlls: stats[i].total,
      })),
    };
  },

  "versions.restore": async (api, args) => {
    const { gameId } = ctx(api);
    const vctx = versionContext(api);
    if (vctx === undefined)
      throw new DomainError(`game versions of ${gameId} are kept only inside a CrossOver bottle`);
    const id = need(args, "id");
    if (!(await listVersions(vctx.root)).some((v) => v.id === id)) {
      throw new DomainError(`no kept game version "${id}"`);
    }
    if (args.confirm !== true && args.confirm !== "true") {
      throw new DomainError(
        "putting a version back replaces game files (the version in place is kept first): pass confirm: true",
      );
    }
    const steam = args.steamLaunchOnly === true || args.steamLaunchOnly === "true";
    return { restored: id, ...(await performRestore(api, id, steam)) };
  },

  // ---- bouteille CrossOver
  bottle: async (api) => {
    const { state, gameId } = ctx(api);
    const gamePath = discoveryByGame(state, gameId)?.path;
    if (gamePath === undefined) throw new DomainError("the game folder is unknown");
    const bottle = bottleForPath(gamePath);
    if (bottle === undefined) return { inBottle: false, gamePath };
    const checks = await checkBottleHealth(bottle, gamePath);
    return {
      inBottle: true,
      bottle: bottle.name,
      ready: checks.every((c) => c.status !== "error"),
      checks: checks.map((c) => ({
        id: c.id,
        status: c.status,
        value: c.value,
        fixable: c.fixable === true,
      })),
    };
  },

  // ---- plugins : place et format light
  "plugin.move": (api, args) => {
    ctx(api);
    const entries = pluginEntries(api);
    const query = need(args, "plugin").toLowerCase();
    const from = entries.findIndex((e) => e.id === query || e.name.toLowerCase() === query);
    if (from < 0)
      throw new DomainError(`no movable plugin "${query}" (base game plugins stay first)`);
    const names = entries.map((e) => e.name);
    const [moved] = names.splice(from, 1);
    let to: number;
    const ref = str(args, "before") ?? str(args, "after");
    if (ref !== undefined) {
      const at = names.findIndex((n) => n.toLowerCase() === ref.toLowerCase());
      if (at < 0) throw new DomainError(`no plugin "${ref}"`);
      to = str(args, "after") !== undefined ? at + 1 : at;
    } else if (typeof args.position === "number" || typeof args.position === "string") {
      to = Math.max(0, Math.min(names.length, Number(args.position)));
    } else {
      throw new DomainError("say where: before, after (a plugin name) or position (a number)");
    }
    names.splice(to, 0, moved);
    const autoEnable = (api.getState() as any).settings.plugins?.autoEnable === true;
    api.store.dispatch(updatePluginOrder(names, false, autoEnable));
    return { plugin: moved, position: to };
  },

  "plugin.light": async (api, args) => {
    const { gameId } = ctx(api);
    if (!supportsESL(gameId)) throw new DomainError("this game has no light plugins");
    const query = need(args, "plugin").toLowerCase();
    const entry = pluginEntries(api).find((e) => e.id === query || e.name.toLowerCase() === query);
    if (entry === undefined) throw new DomainError(`no plugin "${query}"`);
    if (!entry.name.toLowerCase().endsWith(".esp"))
      throw new DomainError("only .esp plugins can change format");
    const enable = args.light !== false && args.light !== "false";
    const info = (api.getState() as any).session.plugins?.pluginInfo?.[entry.id];
    if (enable && info?.isValidAsLightPlugin !== true && args.force !== true) {
      throw new DomainError(
        info === undefined
          ? "LOOT has not checked this plugin yet (open the Plugins page or sort once), or pass force: true"
          : "LOOT says this plugin cannot be light: its record ids are outside the light range",
      );
    }
    let changed = false;
    await makeSetPluginLight(api, () => {
      changed = true;
    })(entry.id, enable);
    if (!changed) throw new DomainError("the plugin file could not be changed (see notifications)");
    api.events.emit("autosort-plugins", false);
    return { plugin: entry.name, light: enable };
  },
};

export const isDomainError = (err: unknown): err is DomainError => err instanceof DomainError;
