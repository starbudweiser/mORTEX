/**
 * mORTEX : poids des textures. Pour chaque texture gagnante (celle que le jeu charge) fournie
 * par un mod, la place qu'elle prend en mémoire vidéo : ses données compressées avec toutes ses
 * mipmaps, calculées depuis l'en-tête DDS. Rangé par mod. Lecture seule ; les résultats sont
 * gardés par fichier (taille et date) jusqu'au prochain calcul.
 */
import { open, stat } from "node:fs/promises";
import { totalmem } from "node:os";
import * as path from "node:path";

import { openBsaHeads } from "@/extensions/ini_editor/bsaRead";
import type { IExtensionApi } from "@/types/IExtensionContext";

import { ddsLayout } from "./fileCheck";
import { fileIndex, filesContext } from "./filesApi";

export interface ITextureWeight {
  path: string;
  bytes: number;
  format?: string;
  width: number;
  height: number;
  /** poids estimé d'après la taille stockée (en-tête illisible dans l'archive) */
  estimated?: boolean;
}

export interface IModWeight {
  modId: string;
  count: number;
  /** côté ≥ 4096 */
  big: number;
  bytes: number;
  /** format le plus fréquent */
  format?: string;
  top: ITextureWeight[];
}

export interface IWeightState {
  running: boolean;
  done: number;
  total: number;
  mods: IModWeight[];
  totalBytes: number;
  textures: number;
  memory: number;
  finished?: number;
}

let state: IWeightState = {
  running: false,
  done: 0,
  total: 0,
  mods: [],
  totalBytes: 0,
  textures: 0,
  memory: totalmem(),
};
const listeners = new Set<(s: IWeightState) => void>();
const publish = (patch: Partial<IWeightState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
};
let generation = 0;
const cache = new Map<string, { stamp: string; w: ITextureWeight }>();

export function subscribeWeight(listener: (s: IWeightState) => void): () => void {
  listeners.add(listener);
  listener(state);
  return () => {
    listeners.delete(listener);
  };
}

export const weightState = (): IWeightState => state;

/** le calcul est à refaire (après un déploiement) */
export function invalidateWeight(): void {
  generation++;
  publish({ finished: undefined, mods: [], totalBytes: 0, textures: 0 });
}

async function readHead(file: string): Promise<Buffer> {
  const h = await open(file, "r");
  try {
    const buf = Buffer.alloc(148);
    const { bytesRead } = await h.read(buf, 0, 148, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await h.close();
  }
}

const tick = () => new Promise((r) => setTimeout(r, 0));

export async function runWeight(api: IExtensionApi): Promise<IWeightState> {
  if (state.running) return state;
  try {
    return await measure(api);
  } catch (err) {
    // ne pas relancer en boucle : le calcul est marqué fini, sans résultat
    publish({ running: false, finished: Date.now() });
    throw err;
  }
}

async function measure(api: IExtensionApi): Promise<IWeightState> {
  const started = generation;
  const ctx = filesContext(api);
  const pending = fileIndex(api);
  if (ctx === undefined || pending === undefined) return state;
  publish({ running: true, done: 0, total: 0 });
  const index = await pending;
  const textures = index.files.filter(
    (f) => f.key.endsWith(".dds") && f.sources[0]?.modId !== undefined,
  );
  publish({ total: textures.length });
  const byMod = new Map<string, { list: ITextureWeight[]; formats: Map<string, number> }>();
  let i = 0;
  const archives = new Map<string, Awaited<ReturnType<typeof openBsaHeads>>>();
  for (const f of textures) {
    const s = f.sources[0];
    let w: ITextureWeight | undefined;
    try {
      if (s.kind === "loose") {
        const file = path.join(ctx.dataPath, f.path);
        const st = await stat(file);
        const stamp = `${st.size}:${st.mtimeMs}`;
        const hit = cache.get(file);
        if (hit?.stamp === stamp) w = hit.w;
        else {
          const l = ddsLayout(await readHead(file));
          w = {
            path: f.path,
            bytes: l?.dataBytes ?? st.size,
            format: l?.format,
            width: l?.width ?? 0,
            height: l?.height ?? 0,
          };
          cache.set(file, { stamp, w });
        }
      } else if (s.archive !== undefined) {
        const key = `${s.archive}|${f.key}`;
        const stamp = String(s.size ?? 0);
        const hit = cache.get(key);
        if (hit?.stamp === stamp) w = hit.w;
        else {
          let reader = archives.get(s.archive);
          if (reader === undefined) {
            reader = await openBsaHeads(path.join(ctx.dataPath, s.archive));
            archives.set(s.archive, reader);
          }
          const data = await reader.head(f.key, 148).catch(() => undefined);
          const l = data !== undefined ? ddsLayout(data) : undefined;
          w = {
            path: f.path,
            bytes: l?.dataBytes ?? s.size ?? 0,
            format: l?.format,
            width: l?.width ?? 0,
            height: l?.height ?? 0,
            estimated: l?.dataBytes === undefined ? true : undefined,
          };
          cache.set(key, { stamp, w });
        }
      }
    } catch {
      w = undefined;
    }
    if (w !== undefined) {
      let m = byMod.get(s.modId!);
      if (m === undefined) byMod.set(s.modId!, (m = { list: [], formats: new Map() }));
      m.list.push(w);
      if (w.format !== undefined) m.formats.set(w.format, (m.formats.get(w.format) ?? 0) + 1);
    }
    if (++i % 200 === 0) {
      publish({ done: i });
      await tick();
    }
  }
  for (const reader of archives.values()) await reader.close().catch(() => undefined);
  const mods: IModWeight[] = [...byMod.entries()].map(([modId, m]) => {
    m.list.sort((a, b) => b.bytes - a.bytes);
    const format = [...m.formats.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return {
      modId,
      count: m.list.length,
      big: m.list.filter((w) => Math.max(w.width, w.height) >= 4096).length,
      bytes: m.list.reduce((sum, w) => sum + w.bytes, 0),
      format,
      top: m.list.slice(0, 10),
    };
  });
  mods.sort((a, b) => b.bytes - a.bytes);
  // un déploiement a eu lieu pendant le calcul : ces chiffres sont périmés
  if (generation !== started) {
    publish({ running: false });
    return state;
  }
  publish({
    running: false,
    done: textures.length,
    mods,
    totalBytes: mods.reduce((s, m) => s + m.bytes, 0),
    textures: mods.reduce((s, m) => s + m.count, 0),
    memory: totalmem(),
    finished: Date.now(),
  });
  return state;
}
