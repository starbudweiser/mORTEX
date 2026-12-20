/**
 * Ce que montre la page Plugins, lu dans le moteur : liste des plugins, ordre de chargement,
 * en-têtes des fichiers (maître, light, maîtres requis) et avis de LOOT. Comme l'ancienne
 * liste de Vortex, ce module lit les en-têtes, interroge LOOT et publie le résultat dans
 * `session.plugins.pluginInfo`, dont dépendent les vérifications de santé et l'assistant.
 */
import { stat } from "node:fs/promises";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";

import { useMainContext } from "@/contexts";
import {
  setPluginEnabled,
  updatePluginOrder,
} from "@/extensions/gamebryo_plugin_management/actions/loadOrder";
import { setPluginInfo } from "@/extensions/gamebryo_plugin_management/actions/plugins";
import { clearUserlist, setGroup } from "@/extensions/gamebryo_plugin_management/actions/userlist";
import { ESPFile } from "@/extensions/gamebryo_plugin_management/esp/ESPFile";
import type { ILOOTList } from "@/extensions/gamebryo_plugin_management/types/ILOOTList";
import type { IPluginLoadOrderEntry } from "@/extensions/gamebryo_plugin_management/types/IPluginLoadOrderEntry";
import type {
  IPluginCombined,
  IPluginLoot,
  IPluginParsed,
  IPlugins,
  IPluginsLoot,
} from "@/extensions/gamebryo_plugin_management/types/IPlugins";
import {
  gameSupported,
  nativePlugins,
  supportsBlueprintPlugins,
  supportsESL,
} from "@/extensions/gamebryo_plugin_management/util/gameSupport";
import { isGhosted, unghost } from "@/extensions/gamebryo_plugin_management/util/ghost";
import { pluginFlags } from "@/extensions/gamebryo_plugin_management/util/pluginFlags";
import { makeSetPluginLight } from "@/extensions/gamebryo_plugin_management/util/pluginLight";
import type { IMod } from "@/extensions/mod_management/types/IMod";
import type { IState } from "@/types/IState";
import { activeGameId } from "@/util/selectors";

import { modLabel } from "./useHomeData";

/** Ce que la page sait d'un plugin, prêt à afficher. */
export type PluginType = "ESM" | "ESP" | "ESL" | "ESH";
export type PluginStatus = "ok" | "missing" | "conf" | "error" | "clean" | "warn" | "info";

export interface IPluginMessage {
  type: number;
  text: string;
}

export interface IPluginRow {
  id: string;
  name: string;
  filePath: string;
  position: number;
  native: boolean;
  blueprint: boolean;
  enabled: boolean;
  ghost: boolean;
  deployed: boolean;
  type: PluginType;
  isLight: boolean;
  modName: string | undefined;
  description: string;
  masters: string[];
  missingMasters: string[];
  /** plugins activés que LOOT déclare incompatibles avec celui-ci (nom de fichier et nom affiché) */
  incompatible: Array<{ name: string; label: string }>;
  messages: IPluginMessage[];
  dirty: boolean;
  /** ce que LOOT compte à nettoyer (d'après SSEEdit), s'il le sait */
  dirtyInfo: { itm: number; udr: number; navmesh: number } | undefined;
  status: PluginStatus;
  parsed: boolean;
  loot: boolean;
  /** passage en light : possible, déjà fait, ou la raison pour laquelle ce n'est pas possible */
  light: "can" | "is" | "not-deployed" | "pending" | "too-big" | "none";
}

const EMPTY_LIST: IPlugins = {};
const EMPTY_LO: Record<string, IPluginLoadOrderEntry> = {};
const EMPTY_MODS: Record<string, IMod> = {};
const EMPTY_USERLIST: ILOOTList = { plugins: [], groups: [] };

/** En-têtes lus, gardés entre deux visites de la page ; la clé change si le fichier change. */
const PARSED = new Map<string, IPluginParsed>();

async function parseOne(filePath: string, gameId: string): Promise<[string, IPluginParsed]> {
  let key = filePath;
  try {
    const st = await stat(filePath);
    key = `${filePath}|${st.size}|${st.mtimeMs}`;
  } catch {
    // fichier absent : la lecture ci-dessous le signalera
  }
  const cached = PARSED.get(key);
  if (cached !== undefined) return [key, cached];
  try {
    const esp = await ESPFile.open(filePath, gameId);
    const parsed: IPluginParsed = {
      ...pluginFlags(filePath, esp, gameId),
      isBlueprint: supportsBlueprintPlugins(gameId) && esp.isBlueprint,
      parseFailed: false,
      description: esp.description,
      author: esp.author,
      masterList: esp.masterList,
      revision: esp.revision,
    };
    PARSED.set(key, parsed);
    return [key, parsed];
  } catch {
    const parsed: IPluginParsed = {
      ...pluginFlags(filePath, { isMaster: false, isLight: false, isMedium: false }, gameId),
      isBlueprint: false,
      parseFailed: true,
      description: "",
      author: "",
      masterList: [],
      revision: 999,
    };
    return [key, parsed];
  }
}

export async function parseAll(
  list: IPlugins,
  gameId: string,
): Promise<Record<string, IPluginParsed>> {
  const ids = Object.keys(list);
  const out: Record<string, IPluginParsed> = {};
  const queue = ids.slice();
  const worker = async () => {
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      const [, parsed] = await parseOne(list[id].filePath, gameId);
      out[id] = parsed;
    }
  };
  await Promise.all(Array.from({ length: 24 }, worker));
  return out;
}

/** Un message de LOOT dans la langue de l'appli, sans balisage markdown. */
function lootText(
  content: string | Array<{ text: string; language: string }>,
  language: string,
  name: string,
): string {
  let text: string;
  if (Array.isArray(content)) {
    const entry =
      content.find((c) => c.language === language) ??
      content.find((c) => c.language === "en") ??
      content[0];
    text = entry?.text ?? "";
  } else {
    text = content;
  }
  return text
    .replace(/%1%/g, `« ${name} »`)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
}

function typeOf(name: string, parsed: IPluginParsed | undefined): PluginType {
  const ext = name.slice(name.lastIndexOf(".")).toLowerCase();
  if (parsed?.isLight === true || ext === ".esl") return "ESL";
  if (parsed?.isMedium === true) return "ESH";
  if (parsed?.isMaster === true || ext === ".esm") return "ESM";
  return "ESP";
}

/** Les lignes de la page Plugins, calculées sans React (aussi pour la CLI et le serveur MCP). */
export function buildRows(input: {
  pluginList: IPlugins;
  loadOrder: Record<string, IPluginLoadOrderEntry>;
  parsed: Record<string, IPluginParsed>;
  loot: IPluginsLoot;
  mods: Record<string, IMod>;
  language: string;
  natives: string[];
  lightGame: boolean;
}): IPluginRow[] {
  const { pluginList, loadOrder, parsed, loot, mods, language, natives, lightGame } = input;

  const nativeIdx: Record<string, number> = {};
  natives.forEach((id, idx) => {
    nativeIdx[id.toLowerCase()] = idx;
  });
  const active = (id: string) =>
    pluginList[id] !== undefined && (pluginList[id].isNative || loadOrder[id]?.enabled === true);
  const ids = Object.keys(pluginList).sort((a, b) => {
    const pa = pluginList[a];
    const pb = pluginList[b];
    const la = pa.isNative ? (nativeIdx[a] ?? 0) : (loadOrder[a]?.loadOrder | 0) + 1000;
    const lb = pb.isNative ? (nativeIdx[b] ?? 0) : (loadOrder[b]?.loadOrder | 0) + 1000;
    return la - lb || a.localeCompare(b);
  });
  return ids.map((id, position): IPluginRow => {
    const plugin = pluginList[id];
    const info = parsed[id];
    const name = unghost(plugin.filePath).split(/[\\/]/).pop() ?? id;
    const lootInfo: IPluginLoot | undefined = loot[name] ?? loot[id];
    const enabled = plugin.isNative || loadOrder[id]?.enabled === true;
    const masters = info?.masterList ?? [];
    const missingMasters = enabled ? masters.filter((m) => !active(m.toLowerCase())) : [];
    const incompatible = enabled
      ? (lootInfo?.incompatibilities ?? [])
          .filter((ref) => active(ref.name.toLowerCase()))
          .map((ref) => ({ name: ref.name, label: ref.display || ref.name }))
      : [];
    const messages = (lootInfo?.messages ?? [])
      .filter((msg) => msg.type !== -1)
      .map((msg) => ({ type: msg.type, text: lootText(msg.content as any, language, name) }));
    const dirty = (lootInfo?.dirtyness ?? []).length > 0;
    const dirtyData = lootInfo?.dirtyness?.[0];
    const dirtyInfo =
      dirtyData === undefined
        ? undefined
        : {
            itm: dirtyData.itmCount ?? 0,
            udr: dirtyData.deletedReferenceCount ?? 0,
            navmesh: dirtyData.deletedNavmeshCount ?? 0,
          };
    const status: PluginStatus =
      missingMasters.length > 0 || plugin.warnings?.["missing-master"] === true
        ? "missing"
        : incompatible.length > 0
          ? "conf"
          : messages.some((m) => m.type === 2)
            ? "error"
            : dirty
              ? "clean"
              : messages.some((m) => m.type === 1)
                ? "warn"
                : messages.length > 0
                  ? "info"
                  : "ok";
    const isLight = info?.isLight === true || name.toLowerCase().endsWith(".esl");
    const deployed = plugin.deployed !== false;
    const isEsp = name.toLowerCase().endsWith(".esp");
    const light: IPluginRow["light"] =
      !lightGame || !isEsp || plugin.isNative
        ? "none"
        : isLight
          ? "is"
          : !deployed
            ? "not-deployed"
            : lootInfo?.isValidAsLightPlugin === undefined
              ? "pending"
              : lootInfo.isValidAsLightPlugin
                ? "can"
                : "too-big";
    const mod = plugin.modId ? mods[plugin.modId] : undefined;
    return {
      id,
      name,
      filePath: plugin.filePath,
      position,
      native: plugin.isNative,
      blueprint: info?.isBlueprint === true,
      enabled,
      ghost: isGhosted(plugin.filePath),
      deployed,
      type: typeOf(name, info),
      isLight,
      modName: mod !== undefined ? modLabel(mod) : undefined,
      description: info?.description ?? "",
      masters,
      missingMasters,
      incompatible,
      dirtyInfo,
      messages,
      dirty,
      status,
      parsed: info !== undefined,
      loot: lootInfo !== undefined,
      light,
    };
  });
}

export function usePlugins(handlers: {
  onSetPluginGhost?: GhostSetter;
  rescanPlugins?: () => void;
}) {
  const { api } = useMainContext();
  const dispatch = useDispatch();
  const store = useStore<IState>();
  const gameId = useSelector(activeGameId);
  const supported = gameSupported(gameId);
  const pluginList =
    useSelector(
      (state: IState) => (state.session as any).plugins?.pluginList as IPlugins | undefined,
    ) ?? EMPTY_LIST;
  const loadOrder =
    useSelector(
      (state: IState) =>
        (state as any).loadOrder as Record<string, IPluginLoadOrderEntry> | undefined,
    ) ?? EMPTY_LO;
  const userlist =
    useSelector((state: IState) => (state as any).userlist as ILOOTList | undefined) ??
    EMPTY_USERLIST;
  const mods = useSelector((state: IState) => state.persistent.mods[gameId]) ?? EMPTY_MODS;
  const language = useSelector((state: IState) => state.settings.interface.language);
  const autoSort = useSelector(
    (state: IState) => (state.settings as any).plugins?.autoSort !== false,
  );
  const autoEnable = useSelector(
    (state: IState) => (state.settings as any).plugins?.autoEnable === true,
  );
  const modsBusy = useSelector(
    (state: IState) => (state.session.base.activity?.mods ?? []).length > 0,
  );
  const sortingActivity = useSelector((state: IState) =>
    (state.session.base.activity?.plugins ?? []).includes("sorting"),
  );

  const [parsed, setParsed] = useState<Record<string, IPluginParsed>>({});
  const [loot, setLoot] = useState<IPluginsLoot>({});
  const [lootReady, setLootReady] = useState(false);
  const [generation, setGeneration] = useState(0);
  const refresh = useCallback(() => setGeneration((g) => g + 1), []);

  // la liste change de forme (plugins ajoutés, retirés, renommés) : on relit
  const shape = useMemo(
    () =>
      Object.keys(pluginList)
        .sort()
        .map((id) => `${id}=${pluginList[id].filePath}`)
        .join("\n"),
    [pluginList],
  );

  useEffect(() => {
    if (!supported || modsBusy) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      const list = (store.getState().session as any).plugins?.pluginList as IPlugins | undefined;
      if (list === undefined) return;
      void parseAll(list, gameId).then((res) => {
        if (cancelled) return;
        setParsed(res);
        if (Object.values(res).some((p) => p.parseFailed)) handlers.rescanPlugins?.();
      });
      api.events.emit("plugin-details", gameId, Object.keys(list), (res: IPluginsLoot) => {
        if (cancelled) return;
        const got = res !== undefined && Object.keys(res).length > 0;
        if (got) {
          setLoot(res);
          setLootReady(true);
        } else if (Object.keys(list).length > 0) {
          // LOOT n'est pas prêt (démarrage, installation en cours) : on redemande plus tard
          setTimeout(() => !cancelled && setGeneration((g) => g + 1), 3000);
        }
      });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [shape, userlist, gameId, supported, modsBusy, generation]);

  const natives = useMemo(() => (supported ? nativePlugins(gameId) : []), [gameId, supported]);
  const lightGame = supported && supportsESL(gameId);

  const rows = useMemo(
    () => buildRows({ pluginList, loadOrder, parsed, loot, mods, language, natives, lightGame }),
    [pluginList, loadOrder, parsed, loot, mods, language, natives, lightGame],
  );

  // publication dans session.plugins.pluginInfo, comme le faisait l'ancienne liste
  useEffect(() => {
    if (Object.keys(parsed).length === 0) return;
    const groups: Record<string, string | undefined> = {};
    for (const entry of userlist.plugins ?? []) {
      if (entry.group !== undefined) groups[entry.name.toLowerCase()] = entry.group;
    }
    let modIndex = 0;
    let eslIndex = 0;
    let mediumIndex = 0;
    const combined: Record<string, IPluginCombined> = {};
    for (const row of rows) {
      const plugin = pluginList[row.id];
      if (plugin === undefined) continue;
      const info = parsed[row.id];
      const indices: { modIndex: number; eslIndex?: number; mediumIndex?: number } =
        !row.enabled && !row.native
          ? { modIndex: -1 }
          : info?.isLight
            ? { modIndex: 0xfe, eslIndex: eslIndex++ }
            : info?.isMedium
              ? { modIndex: 0xfd, mediumIndex: mediumIndex++ }
              : { modIndex: modIndex++ };
      combined[row.id] = {
        id: row.id,
        enabled: plugin.isNative ? undefined : false,
        cleanliness: [],
        dirtyness: [],
        ...plugin,
        ...loadOrder[row.id],
        ...(loot[row.name] ?? loot[row.id]),
        ...info,
        ...(groups[row.id] !== undefined ? { group: groups[row.id] } : {}),
        ...indices,
        name: row.name,
      } as IPluginCombined;
    }
    dispatch(setPluginInfo(combined));
    // seulement quand les données lues changent, pas à chaque déplacement
  }, [parsed, loot]);

  // ---- actions ----

  const setEnabled = useCallback(
    (row: IPluginRow, enabled: boolean) => {
      if (row.native || row.blueprint) return;
      if (row.ghost && handlers.onSetPluginGhost !== undefined) {
        handlers.onSetPluginGhost(row.id, gameId, false, enabled);
      } else {
        dispatch(setPluginEnabled(row.name, enabled));
      }
    },
    [dispatch, gameId, handlers],
  );

  /** Remet l'ordre de chargement à cette liste (plugins du jeu exclus). */
  const applyOrder = useCallback(
    (names: string[]) => {
      dispatch(updatePluginOrder(names, false, autoEnable));
    },
    [dispatch, autoEnable],
  );

  const currentOrder = useCallback(() => rows.filter((r) => !r.native).map((r) => r.name), [rows]);

  /** Déplace un plugin juste avant (ou après) un autre ; renvoie l'ordre d'avant. */
  const moveTo = useCallback(
    (row: IPluginRow, target: IPluginRow, after: boolean): string[] | undefined => {
      if (row.native || row.id === target.id) return undefined;
      const before = currentOrder();
      const names = before.filter((n) => n !== row.name);
      let idx = target.native ? 0 : names.indexOf(target.name);
      if (idx < 0) return undefined;
      if (after && !target.native) idx += 1;
      names.splice(idx, 0, row.name);
      applyOrder(names);
      return before;
    },
    [applyOrder, currentOrder],
  );

  const moveBy = useCallback(
    (row: IPluginRow, delta: number): string[] | undefined => {
      if (row.native) return undefined;
      const before = currentOrder();
      const from = before.indexOf(row.name);
      const to = Math.max(0, Math.min(before.length - 1, from + delta));
      if (from < 0 || from === to) return undefined;
      const names = before.slice();
      names.splice(from, 1);
      names.splice(to, 0, row.name);
      applyOrder(names);
      return before;
    },
    [applyOrder, currentOrder],
  );

  const sort = useCallback(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const before = currentOrder();
        api.events.emit("autosort-plugins", true, (err: Error | null) => {
          if (err) reject(err);
          else {
            refresh();
            resolve(before);
          }
        });
      }),
    [api, currentOrder, refresh],
  );

  const lightSetter = useRef<((id: string, enable: boolean) => Promise<void>) | undefined>(
    undefined,
  );
  if (lightSetter.current === undefined) {
    lightSetter.current = makeSetPluginLight(api, () => refresh());
  }
  const setLight = useCallback(
    async (row: IPluginRow, enable: boolean) => {
      await lightSetter.current?.(row.id, enable);
      api.events.emit("autosort-plugins", false);
    },
    [api],
  );

  const resetRules = useCallback(() => {
    void api
      .showDialog(
        "question",
        "Reset plugin rules",
        {
          text:
            "This removes the groups and rules you added to plugins. The rules from LOOT's " +
            "masterlist stay. The load order is sorted again by LOOT afterwards.",
        },
        [{ label: "Cancel" }, { label: "Reset" }],
      )
      .then((result) => {
        if (result.action !== "Reset") return;
        for (const entry of userlist.plugins ?? []) {
          if (entry.group !== undefined) dispatch(setGroup(entry.name, undefined as any));
        }
        dispatch(clearUserlist());
        api.events.emit("autosort-plugins", false);
      });
  }, [api, dispatch, userlist]);

  const counts = useMemo(() => {
    let enabled = 0;
    let messages = 0;
    let conflicts = 0;
    for (const row of rows) {
      if (row.enabled) enabled += 1;
      if (row.status !== "ok") messages += 1;
      if (row.status === "missing" || row.status === "conf" || row.status === "error")
        conflicts += 1;
    }
    return { total: rows.length, enabled, messages, conflicts };
  }, [rows]);

  return {
    supported,
    gameId,
    rows,
    counts,
    lootReady,
    parsedReady: Object.keys(parsed).length > 0,
    autoSort,
    sorting: sortingActivity,
    setEnabled,
    moveTo,
    moveBy,
    applyOrder,
    sort,
    setLight,
    resetRules,
    refresh,
  };
}

export type GhostSetter = (
  pluginId: string,
  gameMode: string,
  ghosted: boolean,
  enabled: boolean,
) => void;
