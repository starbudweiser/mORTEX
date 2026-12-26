import { setOpenMainPage } from "../../actions";
import {
  closeDialog,
  dismissNotification,
  fireNotificationAction,
} from "../../actions/notifications";
/**
 * mORTEX : les commandes de l'API de contrôle (ligne de commande `mortex`, serveur MCP),
 * exécutées dans le renderer avec l'état et le moteur de l'appli. Chaque commande rend un
 * objet JSON simple ; une erreur est levée avec un message lisible.
 */
import type { IExtensionApi } from "../../types/IExtensionContext";
import type { IState } from "../../types/IState";
import { batchDispatch, toPromise } from "../../util/util";
import { setPluginEnabled } from "../gamebryo_plugin_management/actions/loadOrder";
import { gameData } from "../gamemode_management/gameData";
import { convertId } from "../gamemode_management/queries";
import { discoveryByGame, gameName } from "../gamemode_management/selectors";
import { addModRule, removeModRule } from "../mod_management/actions/mods";
import { findModByRef } from "../mod_management/util/findModByRef";
import { isRequiredRule, testModReference } from "../mod_management/util/testModReference";
import { setModEnabled } from "../profile_management/actions/profiles";
import { setNextProfile } from "../profile_management/actions/settings";
import {
  activeGameId,
  activeProfile,
  lastActiveProfileForGame,
} from "../profile_management/selectors";
import { previousSnapshots, takeSnapshot } from "../time_machine/timeMachineApi";

type Args = Record<string, unknown>;
export type Command = (api: IExtensionApi, args: Args) => unknown;

class CommandError extends Error {}

const str = (args: Args, key: string): string | undefined =>
  typeof args[key] === "string" && (args[key] as string).trim() !== ""
    ? (args[key] as string).trim()
    : undefined;

function need(args: Args, key: string): string {
  const value = str(args, key);
  if (value === undefined) throw new CommandError(`missing argument "${key}"`);
  return value;
}

function bool(args: Args, key: string, fallback: boolean): boolean {
  const value = args[key];
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "on" || value === "yes") return true;
  if (value === "false" || value === "off" || value === "no") return false;
  return fallback;
}

function context(api: IExtensionApi) {
  const state = api.getState() as IState;
  const gameId = activeGameId(state);
  const profile = activeProfile(state);
  if (gameId === undefined || profile === undefined) {
    throw new CommandError("no game is managed yet: open mORTEX and choose a game first");
  }
  return { state, gameId, profile };
}

const modName = (mod: any): string =>
  mod?.attributes?.customFileName ??
  mod?.attributes?.logicalFileName ??
  mod?.attributes?.name ??
  mod?.id;

/** Un mod par son identifiant exact, ou par un nom qui ne désigne qu'un seul mod. */
function findMod(api: IExtensionApi, query: string) {
  const { state, gameId } = context(api);
  const mods = state.persistent.mods[gameId] ?? {};
  if (mods[query] !== undefined) return mods[query];
  const q = query.toLowerCase();
  const exact = Object.values(mods).filter((m) => modName(m).toLowerCase() === q);
  if (exact.length === 1) return exact[0];
  const partial = Object.values(mods).filter((m) => modName(m).toLowerCase().includes(q));
  if (partial.length === 1) return partial[0];
  if (partial.length === 0) throw new CommandError(`no mod matches "${query}"`);
  throw new CommandError(
    `"${query}" matches ${partial.length} mods: ${partial
      .slice(0, 8)
      .map((m) => `${modName(m)} [${m.id}]`)
      .join(", ")}${partial.length > 8 ? ", …" : ""}`,
  );
}

/** le mod désigné par un identifiant ou un nom, avec son nom affiché */
export function findModFor(api: IExtensionApi, query: string): { id: string; name: string } {
  const mod = findMod(api, query);
  return { id: mod.id, name: modName(mod) };
}

function pluginState(api: IExtensionApi) {
  const state = api.getState() as any;
  const list: Record<string, { filePath: string; isNative: boolean; modId?: string }> =
    state.session.plugins?.pluginList ?? {};
  const loadOrder: Record<string, { enabled: boolean; loadOrder: number }> = state.loadOrder ?? {};
  const rows = Object.keys(list)
    .map((id) => ({
      id,
      name: list[id].filePath.split(/[\\/]/).pop() ?? id,
      native: list[id].isNative,
      enabled: list[id].isNative || loadOrder[id]?.enabled === true,
      loadOrder: list[id].isNative ? -1 : (loadOrder[id]?.loadOrder ?? 9999),
      modId: list[id].modId || undefined,
    }))
    .sort((a, b) => a.loadOrder - b.loadOrder || a.name.localeCompare(b.name));
  return rows.map((row, position) => ({ ...row, position }));
}

async function deploy(api: IExtensionApi): Promise<void> {
  await toPromise((cb) => api.events.emit("deploy-mods", cb));
}

/** Une collection installée, par identifiant, slug Nexus ou nom. */
function findCollection(api: IExtensionApi, query: string) {
  const { state, gameId } = context(api);
  const mods = state.persistent.mods[gameId] ?? {};
  const list = Object.values(mods).filter((m) => m.type === "collection");
  const q = query.toLowerCase();
  const match =
    list.find((m) => m.id === query) ??
    list.find((m) => String(m.attributes?.collectionSlug ?? "").toLowerCase() === q) ??
    list.find((m) => modName(m).toLowerCase() === q) ??
    (list.filter((m) => modName(m).toLowerCase().includes(q)).length === 1
      ? list.find((m) => modName(m).toLowerCase().includes(q))
      : undefined);
  if (match === undefined) throw new CommandError(`no installed collection matches "${query}"`);
  return match;
}

const FINISH_ID = "collection-finish";

/** le bilan de fin d'installation d'une collection, s'il attend « Terminé » */
function finishScreen(api: IExtensionApi): { collection: string; name: string } | undefined {
  const info = (api.ext as any).mortexCollectionInstallStep?.();
  if (info?.step !== "review" || info.collectionId === undefined) return undefined;
  const { state, gameId } = context(api);
  const mods = state.persistent.mods[gameId] ?? {};
  return { collection: info.collectionId, name: modName(mods[info.collectionId]) };
}

function sessionSummary(session: any, mods: Record<string, any>) {
  if (session === undefined || session === null) return undefined;
  const members = Object.values(session.mods ?? {}) as Array<{ status: string; type: string }>;
  const count = (status: string) => members.filter((m) => m.status === status).length;
  return {
    collection: session.collectionId,
    name: modName(mods[session.collectionId]),
    requiredTotal: session.totalRequired,
    optionalTotal: session.totalOptional,
    downloaded: session.downloadedCount,
    installed: session.installedCount,
    failed: session.failedCount,
    skipped: session.ignoredCount,
    pending: count("pending"),
    downloading: count("downloading"),
    installing: count("installing"),
    stalled: session.stalled === true,
  };
}

interface IFileConflict {
  otherMod: { id: string; name?: string };
  files: string[];
  suggestion: "before" | "after" | null;
}

const ORDER_RULES = ["before", "after", "conflicts"];

/** La règle d'ordre que le mod a déjà envers l'autre, s'il en a une. */
function orderRule(mod: any, other: any) {
  return (mod?.rules ?? []).find(
    (rule: any) => ORDER_RULES.includes(rule.type) && testModReference(other, rule.reference),
  );
}

/** Les conflits de fichiers entre mods, une fois par paire, avec leur état. */
function fileConflicts(api: IExtensionApi) {
  const { state, gameId } = context(api);
  const mods = state.persistent.mods[gameId] ?? {};
  const deps = (state.session as any).dependencies ?? {};
  const conflicts: Record<string, IFileConflict[]> = deps.conflicts ?? {};
  const seen = new Set<string>();
  const out: Array<Record<string, unknown>> = [];
  for (const [modId, list] of Object.entries(conflicts)) {
    for (const conflict of list ?? []) {
      const otherId = conflict.otherMod?.id;
      if (otherId === undefined || mods[modId] === undefined || mods[otherId] === undefined)
        continue;
      const key = [modId, otherId].sort().join("\u0000");
      if (seen.has(key)) continue;
      seen.add(key);
      const mine = orderRule(mods[modId], mods[otherId]);
      const theirs = orderRule(mods[otherId], mods[modId]);
      out.push({
        mod: modId,
        modName: modName(mods[modId]),
        other: otherId,
        otherName: modName(mods[otherId]),
        files: conflict.files.length,
        sampleFiles: conflict.files.slice(0, 5),
        suggestion: conflict.suggestion,
        rule: mine?.type ?? (theirs ? `other ${theirs.type}` : null),
        resolved: mine !== undefined || theirs !== undefined,
      });
    }
  }
  return { conflicts: out, checking: deps.conflicts === undefined };
}

/** Pose « mod avant/après l'autre » (en retirant l'ancienne règle d'ordre entre les deux). */
function setOrderRule(
  api: IExtensionApi,
  modId: string,
  otherId: string,
  type: "before" | "after" | "none",
) {
  const { state, gameId } = context(api);
  const mods = state.persistent.mods[gameId] ?? {};
  const actions: any[] = [];
  const mine = orderRule(mods[modId], mods[otherId]);
  const theirs = orderRule(mods[otherId], mods[modId]);
  if (mine !== undefined) actions.push(removeModRule(gameId, modId, mine));
  if (theirs !== undefined) actions.push(removeModRule(gameId, otherId, theirs));
  if (type !== "none") {
    actions.push(
      addModRule(gameId, modId, { type, reference: { id: otherId, versionMatch: "*" } } as any),
    );
  }
  batchDispatch(api.store, actions);
}

const SECRET_KEY =
  /token|apikey|api_key|password|secret|oauth|credential|cookie|session_?id|email/i;

/** Copie lisible d'une partie de l'état : secrets masqués, taille bornée. */
function redact(value: unknown, depth = 0): unknown {
  if (depth > 40) return "[too deep]";
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SECRET_KEY.test(key) ? "[hidden]" : redact(v, depth + 1);
    }
    return out;
  }
  return typeof value === "function" ? "[function]" : value;
}

function dialogText(content: any): string {
  return String(content?.text ?? content?.message ?? content?.bbcode ?? content?.md ?? "")
    .replace(/\[\/?[a-z]+[^\]]*\]/gi, "")
    .trim();
}

/** L'installateur FOMOD affiché en ce moment (choix d'options d'un mod). */
function fomodNow(api: IExtensionApi) {
  const dialog = (api.getState() as any).session?.fomod?.installer?.dialog;
  const instanceId: string | undefined = dialog?.activeInstanceId ?? undefined;
  const instance = instanceId ? dialog?.instances?.[instanceId] : undefined;
  if (instanceId === undefined || instance?.state === undefined) return undefined;
  const { installSteps, currentStep } = instance.state;
  return {
    instanceId,
    info: instance.info,
    steps: installSteps as any[],
    current: currentStep as number,
  };
}

function fomodView(api: IExtensionApi) {
  const now = fomodNow(api);
  if (now === undefined) return { active: false };
  const step = now.steps[now.current];
  const visible = now.steps.filter((s) => s.visible);
  return {
    active: true,
    mod: now.info?.moduleName,
    step: { index: visible.indexOf(step) + 1, of: visible.length, name: step?.name },
    isLastStep: !now.steps.some((s, i) => i > now.current && s.visible),
    groups: (step?.optionalFileGroups?.group ?? []).map((g: any) => ({
      id: g.id,
      name: g.name,
      type: g.type,
      options: g.options.map((o: any) => ({
        id: o.id,
        name: o.name,
        selected: o.selected,
        type: o.type,
        description: String(o.description ?? "").slice(0, 400),
      })),
    })),
  };
}

export const COMMANDS: Record<string, Command> = {
  status: (api) => {
    const { state, gameId, profile } = context(api);
    const mods = state.persistent.mods[gameId] ?? {};
    const enabled = Object.keys(profile.modState ?? {}).filter(
      (id) => profile.modState[id]?.enabled && mods[id] !== undefined,
    );
    const plugins = pluginState(api);
    return {
      game: {
        id: gameId,
        name: gameName(state, gameId),
        path: discoveryByGame(state, gameId)?.path,
      },
      profile: { id: profile.id, name: profile.name },
      mods: { installed: Object.keys(mods).length, enabled: enabled.length },
      plugins: { total: plugins.length, enabled: plugins.filter((p) => p.enabled).length },
      deploymentNeeded: (state.persistent as any).deployment?.needToDeploy?.[gameId] === true,
      activity: state.session.base.activity ?? {},
    };
  },

  games: (api) => {
    const state = api.getState() as IState;
    const current = activeGameId(state);
    const discovered = state.settings.gameMode.discovered ?? {};
    return Object.keys(discovered)
      .filter((id) => discovered[id]?.path !== undefined && discovered[id]?.hidden !== true)
      .map((id) => ({
        id,
        name: gameName(state, id),
        path: discovered[id].path,
        active: id === current,
        managed: lastActiveProfileForGame(state, id) !== undefined,
      }));
  },

  "game.switch": (api, args) => {
    const state = api.getState() as IState;
    const id = need(args, "id");
    const profileId = lastActiveProfileForGame(state, id);
    if (profileId === undefined) {
      throw new CommandError(`"${id}" is not managed yet: add it once from the Games page`);
    }
    api.store.dispatch(setNextProfile(profileId));
    return { switching: id, profile: profileId };
  },

  profiles: (api) => {
    const { state, gameId, profile } = context(api);
    return Object.values(state.persistent.profiles)
      .filter((p) => p.gameId === gameId)
      .map((p) => ({
        id: p.id,
        name: p.name,
        active: p.id === profile.id,
        enabledMods: Object.values(p.modState ?? {}).filter((m) => m.enabled).length,
      }));
  },

  "profile.switch": (api, args) => {
    const { state, gameId } = context(api);
    const query = need(args, "profile");
    const candidates = Object.values(state.persistent.profiles).filter((p) => p.gameId === gameId);
    const match =
      candidates.find((p) => p.id === query) ??
      candidates.find((p) => p.name.toLowerCase() === query.toLowerCase());
    if (match === undefined) throw new CommandError(`no profile "${query}" for ${gameId}`);
    api.store.dispatch(setNextProfile(match.id));
    return { switching: match.id, name: match.name };
  },

  mods: (api, args) => {
    const { state, gameId, profile } = context(api);
    const mods = state.persistent.mods[gameId] ?? {};
    const search = str(args, "search")?.toLowerCase();
    const onlyEnabled = bool(args, "enabled", false);
    return Object.values(mods)
      .map((mod) => ({
        id: mod.id,
        name: modName(mod),
        version: mod.attributes?.version,
        enabled: profile.modState?.[mod.id]?.enabled === true,
        state: mod.state,
        source: mod.attributes?.source,
        nexusModId: mod.attributes?.modId,
      }))
      .filter(
        (m) =>
          (!onlyEnabled || m.enabled) &&
          (search === undefined || m.name.toLowerCase().includes(search)),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  "mod.enable": async (api, args) => {
    const { gameId, profile } = context(api);
    const mod = findMod(api, need(args, "mod"));
    const enabled = bool(args, "enabled", true);
    batchDispatch(api.store, [setModEnabled(profile.id, mod.id, enabled)]);
    api.events.emit("mods-enabled", [mod.id], enabled, gameId);
    if (bool(args, "deploy", false)) await deploy(api);
    return { mod: mod.id, name: modName(mod), enabled };
  },

  deploy: async (api) => {
    context(api);
    await deploy(api);
    return { deployed: true };
  },

  plugins: (api, args) => {
    context(api);
    const search = str(args, "search")?.toLowerCase();
    const onlyEnabled = bool(args, "enabled", false);
    return pluginState(api)
      .filter(
        (p) =>
          (!onlyEnabled || p.enabled) &&
          (search === undefined || p.name.toLowerCase().includes(search)),
      )
      .map(({ id, name, position, enabled, native }) => ({ id, name, position, enabled, native }));
  },

  "plugin.enable": (api, args) => {
    context(api);
    const query = need(args, "plugin").toLowerCase();
    const plugin = pluginState(api).find((p) => p.id === query || p.name.toLowerCase() === query);
    if (plugin === undefined) throw new CommandError(`no plugin "${query}"`);
    if (plugin.native)
      throw new CommandError(`${plugin.name} belongs to the base game and is always active`);
    const enabled = bool(args, "enabled", true);
    api.store.dispatch(setPluginEnabled(plugin.name, enabled));
    return { plugin: plugin.name, enabled };
  },

  "plugins.sort": async (api) => {
    context(api);
    await toPromise((cb) => api.events.emit("autosort-plugins", true, cb));
    return { sorted: true };
  },

  install: async (api, args) => {
    context(api);
    const archive = need(args, "path");
    if (args.url !== undefined) throw new CommandError("give either url or path, not both");
    const modId = await new Promise<string>((resolve, reject) =>
      api.events.emit("start-install", archive, (err: Error | null, id: string) =>
        err ? reject(err) : resolve(id),
      ),
    );
    if (bool(args, "enable", true)) {
      const { gameId, profile } = context(api);
      api.store.dispatch(setModEnabled(profile.id, modId, true));
      api.events.emit("mods-enabled", [modId], true, gameId);
    }
    if (bool(args, "deploy", false)) await deploy(api);
    return { installed: modId };
  },

  snapshots: async (api) => {
    context(api);
    const list = await previousSnapshots(api);
    return list.map((s) => ({
      id: s.id,
      created: new Date(s.created).toISOString(),
      reason: s.reason,
      profile: s.profileName,
      mods: s.modCount,
      enabled: s.enabledCount,
    }));
  },

  "snapshot.create": async (api) => {
    context(api);
    const snapshot = await takeSnapshot(api, "manual");
    if (snapshot === undefined) {
      throw new CommandError(
        "Time Machine is not available for this game (see its page in mORTEX)",
      );
    }
    return {
      id: snapshot.id,
      created: new Date(snapshot.created).toISOString(),
      mods: snapshot.modCount,
    };
  },

  collections: (api) => {
    const { state, gameId, profile } = context(api);
    const mods = state.persistent.mods[gameId] ?? {};
    const activeId = (state.session as any).collections?.activeSession?.collectionId;
    return Object.values(mods)
      .filter((m) => m.type === "collection")
      .map((m) => {
        const required = (m.rules ?? []).filter((r) => isRequiredRule(r as any));
        return {
          id: m.id,
          name: modName(m),
          slug: m.attributes?.collectionSlug,
          revision: m.attributes?.revisionNumber,
          enabled: profile.modState?.[m.id]?.enabled === true,
          requiredMods: required.length,
          missingMods: required.filter((r) => findModByRef(r.reference, mods) === undefined).length,
          installing: m.id === activeId,
        };
      });
  },

  "collection.progress": (api) => {
    const { state, gameId } = context(api);
    const mods = state.persistent.mods[gameId] ?? {};
    const tracking = (state.session as any).collections ?? {};
    const finish = finishScreen(api);
    const active = sessionSummary(tracking.activeSession, mods);
    if (active !== undefined)
      return { active: true, ...active, waitingForDone: finish !== undefined };
    const last = tracking.lastActiveSessionId
      ? tracking.sessionHistory?.[tracking.lastActiveSessionId]
      : undefined;
    return {
      active: false,
      last: sessionSummary(last, mods) ?? null,
      waitingForDone: finish !== undefined,
    };
  },

  /** Le lien nxm:// d'une collection, à partir de son slug (jeu actif par défaut). */
  "collection.url": (api, args) => {
    const { state, gameId } = context(api);
    const slug = need(args, "slug");
    const revision =
      str(args, "revision") ??
      (typeof args.revision === "number" ? String(args.revision) : "latest");
    const domain =
      str(args, "game") ?? convertId(gameData(state), { vortexGameId: gameId }, "gameDomain");
    if (domain === undefined) throw new CommandError(`no Nexus Mods domain known for ${gameId}`);
    return { url: `nxm://${domain}/collections/${slug}/revisions/${revision}` };
  },

  "collection.pause": (api, args) => {
    const { gameId } = context(api);
    const collection = findCollection(api, need(args, "collection"));
    api.events.emit("pause-collection", gameId, collection.id);
    return { paused: collection.id, name: modName(collection) };
  },

  "collection.resume": (api, args) => {
    const { gameId } = context(api);
    const collection = findCollection(api, need(args, "collection"));
    api.events.emit("resume-collection", gameId, collection.id);
    return { resumed: collection.id, name: modName(collection) };
  },

  "mods.conflicts": (api, args) => {
    const result = fileConflicts(api);
    const onlyOpen = bool(args, "unresolved", false);
    return onlyOpen
      ? { ...result, conflicts: result.conflicts.filter((c) => !c.resolved) }
      : result;
  },

  "mod.order": async (api, args) => {
    const mod = findMod(api, need(args, "mod"));
    const other = findMod(api, need(args, "other"));
    const rule = need(args, "rule");
    if (rule !== "before" && rule !== "after" && rule !== "none") {
      throw new CommandError('rule must be "before", "after" or "none"');
    }
    setOrderRule(api, mod.id, other.id, rule);
    if (bool(args, "deploy", false)) await deploy(api);
    return { mod: modName(mod), rule, other: modName(other) };
  },

  /** Applique la suggestion de l'appli à chaque conflit encore ouvert qui en a une. */
  "mods.conflicts.suggested": async (api, args) => {
    const { conflicts } = fileConflicts(api);
    const applied: Array<Record<string, unknown>> = [];
    const left: Array<Record<string, unknown>> = [];
    for (const c of conflicts) {
      if (c.resolved) continue;
      if (c.suggestion === "before" || c.suggestion === "after") {
        setOrderRule(api, c.mod as string, c.other as string, c.suggestion);
        applied.push({ mod: c.modName, rule: c.suggestion, other: c.otherName });
      } else {
        left.push({ mod: c.modName, other: c.otherName, files: c.files });
      }
    }
    if (applied.length > 0 && bool(args, "deploy", false)) await deploy(api);
    return { applied, noSuggestion: left };
  },

  "state.get": (api, args) => {
    const raw = args.path;
    const parts = Array.isArray(raw)
      ? raw.map(String)
      : (typeof raw === "string" ? raw : "").split(".").filter((p) => p !== "");
    if (parts[0] === "confidential" || parts.some((p) => SECRET_KEY.test(p)))
      throw new CommandError("this part of the state is private");
    let node: unknown = api.getState();
    for (const part of parts) {
      if (node === null || typeof node !== "object")
        throw new CommandError(`nothing at "${parts.join(".")}"`);
      node = (node as Record<string, unknown>)[part];
    }
    const value = redact(node);
    const text = JSON.stringify(value) ?? "null";
    if (text.length > 2_000_000) {
      return {
        tooLarge: true,
        size: text.length,
        keys:
          value !== null && typeof value === "object"
            ? Object.keys(value as object).slice(0, 500)
            : [],
      };
    }
    return value;
  },

  dialogs: (api) => {
    const dialogs: any[] = (api.getState() as IState).session.notifications.dialogs ?? [];
    const finish = finishScreen(api);
    const listed = dialogs.map((d) => ({
      id: d.id,
      type: d.type,
      title: d.title,
      text: dialogText(d.content),
      actions: d.actions,
      defaultAction: d.defaultAction,
      inputs: (d.content?.input ?? []).map((i: any) => ({
        id: i.id,
        label: i.label,
        value: i.value,
      })),
      checkboxes: (d.content?.checkboxes ?? []).map((c: any) => ({
        id: c.id,
        text: c.text ?? dialogText({ bbcode: c.bbcode }),
        value: c.value,
      })),
      choices: (d.content?.choices ?? []).map((c: any) => ({
        id: c.id,
        text: c.text,
        value: c.value,
      })),
    }));
    // le bilan de fin d'une collection n'est pas un dialogue mORTEX : il attend « Done »
    if (finish !== undefined) {
      listed.push({
        id: FINISH_ID,
        type: "info",
        title: "Collection installation complete",
        text: `${finish.name} is installed. The summary waits for "Done".`,
        actions: ["Done"],
        defaultAction: "Done",
        inputs: [],
        checkboxes: [],
        choices: [],
      });
    }
    return listed;
  },

  "dialog.answer": async (api, args) => {
    const dialogs: any[] = (api.getState() as IState).session.notifications.dialogs ?? [];
    const id = str(args, "id");
    if (id === FINISH_ID || (id === undefined && dialogs.length === 0 && finishScreen(api))) {
      if (finishScreen(api) === undefined) throw new CommandError(`no open dialog "${FINISH_ID}"`);
      if (need(args, "action").toLowerCase() !== "done") {
        throw new CommandError(`"${str(args, "action")}" is not a button of this dialog (Done)`);
      }
      await (api.ext as any).mortexCollectionInstallContinue?.();
      return { answered: FINISH_ID, action: "Done" };
    }
    const dialog = id === undefined ? dialogs[0] : dialogs.find((d) => d.id === id);
    if (dialog === undefined)
      throw new CommandError(id ? `no open dialog "${id}"` : "no dialog is open");
    const wanted = need(args, "action");
    const action = (dialog.actions as string[]).find(
      (a) => a.toLowerCase() === wanted.toLowerCase(),
    );
    if (action === undefined) {
      throw new CommandError(
        `"${wanted}" is not a button of this dialog (${dialog.actions.join(", ")})`,
      );
    }
    const values = (args.values ?? {}) as Record<string, unknown>;
    const data: Record<string, unknown> = {};
    for (const box of [...(dialog.content?.checkboxes ?? []), ...(dialog.content?.choices ?? [])]) {
      data[box.id] = values[box.id] ?? box.value;
    }
    for (const input of dialog.content?.input ?? []) {
      data[input.id] = values[input.id] ?? input.value;
    }
    api.store.dispatch(closeDialog(dialog.id, action, data) as any);
    return { answered: dialog.title, action };
  },

  notifications: (api) => {
    const list: any[] = (api.getState() as IState).session.notifications.notifications ?? [];
    return list.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: String(n.message ?? "").replace(/{{\s*(\w+)\s*}}/g, (_m: string, k: string) =>
        String(n.replace?.[k] ?? ""),
      ),
      progress: n.progress,
      actions: (n.actions ?? []).map((a: any) => a.title),
    }));
  },

  "notification.action": (api, args) => {
    const list: any[] = (api.getState() as IState).session.notifications.notifications ?? [];
    const noti = list.find((n) => n.id === need(args, "id"));
    if (noti === undefined) throw new CommandError(`no notification "${str(args, "id") ?? ""}"`);
    const wanted = need(args, "action");
    const idx = (noti.actions ?? []).findIndex(
      (a: any, i: number) =>
        String(i) === wanted || String(a.title).toLowerCase() === wanted.toLowerCase(),
    );
    if (idx < 0) throw new CommandError(`no action "${wanted}" on this notification`);
    fireNotificationAction(noti.id, noti.process, idx, () =>
      api.store.dispatch(dismissNotification(noti.id) as any),
    );
    return { triggered: noti.actions[idx].title };
  },

  "notification.dismiss": (api, args) => {
    api.store.dispatch(dismissNotification(need(args, "id")) as any);
    return { dismissed: args.id };
  },

  fomod: (api) => fomodView(api),

  "fomod.select": (api, args) => {
    const now = fomodNow(api);
    if (now === undefined) throw new CommandError("no FOMOD installer is open");
    const step = now.steps[now.current];
    const groups: any[] = step?.optionalFileGroups?.group ?? [];
    const groupQuery =
      typeof args.group === "number" || typeof args.group === "string" ? String(args.group) : "";
    const group = groups.find(
      (g) =>
        String(g.id) === groupQuery || String(g.name).toLowerCase() === groupQuery.toLowerCase(),
    );
    if (group === undefined) throw new CommandError(`no group "${groupQuery}" in this step`);
    const wanted = (Array.isArray(args.options) ? args.options : [args.options]).filter(
      (o) => o !== undefined,
    );
    const ids = wanted.map((w) => {
      const option = group.options.find(
        (o: any) =>
          o.id === w ||
          String(o.id) === String(w) ||
          String(o.name).toLowerCase() === String(w).toLowerCase(),
      );
      if (option === undefined)
        throw new CommandError(`no option "${String(w)}" in group "${group.name}"`);
      return option.id as number;
    });
    api.events.emit(`fomod-installer-select-${now.instanceId}`, step.id, group.id, ids);
    return { group: group.name, selected: ids };
  },

  "fomod.next": (api) => {
    const now = fomodNow(api);
    if (now === undefined) throw new CommandError("no FOMOD installer is open");
    const last = !now.steps.some((s, i) => i > now.current && s.visible);
    api.events.emit(
      `fomod-installer-continue-${now.instanceId}`,
      last ? "finish" : "forward",
      now.current,
    );
    return { moved: last ? "finish" : "forward" };
  },

  "fomod.back": (api) => {
    const now = fomodNow(api);
    if (now === undefined) throw new CommandError("no FOMOD installer is open");
    api.events.emit(`fomod-installer-continue-${now.instanceId}`, "back", now.current);
    return { moved: "back" };
  },

  "fomod.cancel": (api) => {
    const now = fomodNow(api);
    if (now === undefined) throw new CommandError("no FOMOD installer is open");
    api.events.emit(`fomod-installer-cancel-${now.instanceId}`);
    return { cancelled: true };
  },

  "page.open": (api, args) => {
    api.store.dispatch(setOpenMainPage(need(args, "page"), false));
    return { opened: args.page };
  },
};

export const isCommandError = (err: unknown): err is CommandError => err instanceof CommandError;
