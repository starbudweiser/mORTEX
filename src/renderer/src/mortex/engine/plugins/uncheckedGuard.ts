/**
 * mORTEX : plugins décochés par le jeu. Au lancement d'une partie par mORTEX, on note les
 * plugins cochés dans plugins.txt ; à la fin, ceux qui ne le sont plus (alors que mORTEX les
 * tient toujours pour actifs) ont été décochés par le jeu, en général parce qu'un maître manque.
 * La feuille le dit et propose de les recocher par l'état des plugins de mORTEX.
 */
import { open, readdir, readFile } from "node:fs/promises";
import * as path from "node:path";

import { setOpenMainPage } from "@/actions/session";
import { setPluginEnabled } from "@/extensions/gamebryo_plugin_management/actions/loadOrder";
import {
  nativePlugins,
  pluginPath,
} from "@/extensions/gamebryo_plugin_management/util/gameSupport";
import { log } from "@/logging";
import type { IExtensionApi } from "@/types/IExtensionContext";

import { activePlugins } from "../files/fileIndex";
import { filesContext } from "../files/filesApi";

/** plugins cochés (« * ») de plugins.txt, avec leur casse */
export function checkedPlugins(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const m = /^\*(.+)$/.exec(raw.trim());
    if (m !== null) out.push(m[1].trim());
  }
  return out;
}

/** maîtres (sous-enregistrements MAST) de l'en-tête TES4 d'un plugin */
export function readMasters(head: Buffer): string[] | undefined {
  if (head.length < 24 || head.toString("latin1", 0, 4) !== "TES4") return undefined;
  const size = head.readUInt32LE(4);
  const end = Math.min(head.length, 24 + size);
  const out: string[] = [];
  let p = 24;
  while (p + 6 <= end) {
    const type = head.toString("latin1", p, p + 4);
    const len = head.readUInt16LE(p + 4);
    const data = p + 6;
    if (type === "MAST") {
      const z = head.indexOf(0, data);
      out.push(head.toString("latin1", data, z >= 0 && z < data + len ? z : data + len));
    }
    p = data + len;
  }
  return out;
}

export type UncheckedReason =
  | { kind: "missingMaster"; master: string }
  | { kind: "disabledMaster"; master: string }
  | { kind: "unknown" };

export interface IUnchecked {
  name: string;
  reason: UncheckedReason;
}

export interface IUncheckedRequest {
  plugins: IUnchecked[];
  started: number;
  ended: number;
  resolve: (choice: "recheck" | "plugins" | "close") => void;
}

let snapshot: { names: string[]; started: number } | undefined;
let request: IUncheckedRequest | undefined;
const listeners = new Set<(r: IUncheckedRequest | undefined) => void>();
const publish = (r: IUncheckedRequest | undefined) => {
  request = r;
  listeners.forEach((l) => l(r));
};

export function subscribeUnchecked(listener: (r: IUncheckedRequest | undefined) => void) {
  listeners.add(listener);
  listener(request);
  return () => {
    listeners.delete(listener);
  };
}

function pluginsTxt(api: IExtensionApi): string | undefined {
  const ctx = filesContext(api);
  if (ctx === undefined) return undefined;
  try {
    return path.join(pluginPath(ctx.gameId), "plugins.txt");
  } catch {
    return undefined;
  }
}

/** au lancement d'une partie par mORTEX */
export async function onPluginsPlayStarted(api: IExtensionApi, started: number): Promise<void> {
  const file = pluginsTxt(api);
  if (file === undefined) return;
  const text = await readFile(file, "latin1").catch(() => undefined);
  snapshot = text !== undefined ? { names: checkedPlugins(text), started } : undefined;
}

async function head(file: string): Promise<Buffer | undefined> {
  try {
    const h = await open(file, "r");
    try {
      const buf = Buffer.alloc(16384);
      const { bytesRead } = await h.read(buf, 0, buf.length, 0);
      return buf.subarray(0, bytesRead);
    } finally {
      await h.close();
    }
  } catch {
    return undefined;
  }
}

/** ce que le jeu a décoché, et pourquoi */
export async function findUnchecked(
  before: string[],
  after: string[],
  dataPath: string,
  stillEnabled: (name: string) => boolean,
  /** maîtres toujours chargés (natifs et Skyrim.ccc), absents de plugins.txt ; en minuscules */
  implicit: ReadonlySet<string>,
): Promise<IUnchecked[]> {
  const afterSet = new Set(after.map((n) => n.toLowerCase()));
  const lost = before.filter((n) => !afterSet.has(n.toLowerCase()) && stillEnabled(n));
  if (lost.length === 0) return [];
  const present = new Set(
    (await readdir(dataPath).catch(() => [] as string[])).map((n) => n.toLowerCase()),
  );
  const out: IUnchecked[] = [];
  for (const name of lost) {
    const masters = readMasters((await head(path.join(dataPath, name))) ?? Buffer.alloc(0)) ?? [];
    const missing = masters.find((m) => !present.has(m.toLowerCase()));
    const disabled = masters.find(
      (m) =>
        present.has(m.toLowerCase()) &&
        !afterSet.has(m.toLowerCase()) &&
        !implicit.has(m.toLowerCase()),
    );
    out.push({
      name,
      reason:
        missing !== undefined
          ? { kind: "missingMaster", master: missing }
          : disabled !== undefined
            ? { kind: "disabledMaster", master: disabled }
            : { kind: "unknown" },
    });
  }
  return out;
}

/** à la fin de la partie */
export async function onPluginsPlayEnded(api: IExtensionApi): Promise<boolean> {
  const snap = snapshot;
  snapshot = undefined;
  const file = pluginsTxt(api);
  const ctx = filesContext(api);
  if (snap === undefined || file === undefined || ctx === undefined || listeners.size === 0) {
    return false;
  }
  // le jeu réécrit plugins.txt en quittant : on lui laisse un instant
  await new Promise((r) => setTimeout(r, 3000));
  const text = await readFile(file, "latin1").catch(() => undefined);
  if (text === undefined) return false;
  // mORTEX suit plugins.txt et adopte les changements du jeu : seule la comparaison des deux
  // relevés du fichier dit ce que le jeu a décoché
  let natives: string[];
  try {
    natives = nativePlugins(ctx.gameId);
  } catch {
    natives = [];
  }
  const implicit = await activePlugins("", natives, path.join(ctx.gamePath, "Skyrim.ccc"));
  const lost = await findUnchecked(
    snap.names,
    checkedPlugins(text),
    ctx.dataPath,
    () => true,
    new Set(implicit.map((p) => p.toLowerCase())),
  );
  if (lost.length === 0) return false;
  log("info", "plugins décochés par le jeu", { plugins: lost.map((l) => l.name) });
  const choice = await new Promise<"recheck" | "plugins" | "close">((resolve) =>
    publish({
      plugins: lost,
      started: snap.started,
      ended: Date.now(),
      resolve: (c) => {
        publish(undefined);
        resolve(c);
      },
    }),
  );
  if (choice === "recheck") {
    for (const p of lost) api.store.dispatch(setPluginEnabled(p.name, true));
  }
  if (choice === "plugins") {
    api.store.dispatch(setOpenMainPage("gamebryo-plugins", false));
  }
  return true;
}
