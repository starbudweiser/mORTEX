/**
 * Vérification des fichiers abîmés, en tâche de fond : les .dds et .nif des dossiers des mods
 * actifs (gagnants ou écartés), lus jusqu'à 4 Ko. Les résultats sont gardés par fichier (taille
 * et date) dans `<bouteille>/mortex-time-machine/<jeu>/files-check.json` : après un déploiement,
 * seuls les fichiers nouveaux ou changés sont relus. Rien n'est modifié.
 */
import { mkdir, open, readdir, readFile, stat, writeFile } from "node:fs/promises";
import * as path from "node:path";

import { installPathForGame } from "@/extensions/mod_management/selectors";
import { timeMachineContext } from "@/extensions/time_machine/timeMachineApi";
import { log } from "@/logging";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { activeProfile } from "@/util/selectors";

import { CHECKED_EXT, checkFile, type IFileIssue } from "./fileCheck";
import { filesContext } from "./filesApi";

export interface IIssueRow {
  modId: string;
  /** chemin dans le mod (donc sous Data), « / » comme séparateur */
  relPath: string;
  issue: IFileIssue;
}

export interface ICheckState {
  running: boolean;
  done: number;
  total: number;
  issues: IIssueRow[];
  /** fin de la dernière vérification, nombre de fichiers et de mods vus, durée */
  finished?: number;
  checked?: number;
  mods?: number;
  ms?: number;
}

interface ICacheEntry {
  size: number;
  mtime: number;
  issue?: IFileIssue;
}

const CACHE_VERSION = 3;
const HEAD_BYTES = 4096;

let state: ICheckState = { running: false, done: 0, total: 0, issues: [] };
let stopRequested = false;
/** un appel pendant une vérification la fait reprendre à la fin */
let again = false;
/** une vérification lancée avant un changement de jeu ne publie plus rien */
let generation = 0;
let gameKey: string | undefined;
const listeners = new Set<(s: ICheckState) => void>();
const publish = (patch: Partial<ICheckState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
};

export function subscribeCheck(listener: (s: ICheckState) => void): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

export const checkState = (): ICheckState => state;

/** autre jeu ou autre profil : les résultats affichés ne le concernent plus */
export function resetCheck(): void {
  generation++;
  again = false;
  gameKey = undefined;
  state = { running: false, done: 0, total: 0, issues: [] };
  publish({});
}

export function stopCheck(): void {
  again = false;
  stopRequested = true;
}

async function walk(dir: string, rel = "", out: string[] = []): Promise<string[]> {
  const entries = await readdir(path.join(dir, rel), { withFileTypes: true }).catch(() => []);
  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    const child = rel === "" ? e.name : `${rel}/${e.name}`;
    if (e.isDirectory()) await walk(dir, child, out);
    else if (CHECKED_EXT.test(e.name)) out.push(child);
  }
  return out;
}

async function readHead(file: string): Promise<Buffer> {
  const handle = await open(file, "r");
  try {
    const buf = Buffer.alloc(HEAD_BYTES);
    const { bytesRead } = await handle.read(buf, 0, HEAD_BYTES, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

const tick = () => new Promise((r) => setTimeout(r, 0));

/** lance la vérification (une seule à la fois) ; rend l'état à la fin */
export async function runCheck(api: IExtensionApi): Promise<ICheckState> {
  if (state.running) {
    again = true;
    return state;
  }
  const ctx = filesContext(api);
  const tm = timeMachineContext(api);
  const st: IState = api.getState();
  const profile = activeProfile(st);
  const staging = ctx !== undefined ? installPathForGame(st, ctx.gameId) : undefined;
  if (ctx === undefined || staging === undefined || profile === undefined) return state;
  const key = `${ctx.gameId}|${profile.id}`;
  if (key !== gameKey) {
    gameKey = key;
    state = { running: false, done: 0, total: 0, issues: [] };
  }
  const t0 = Date.now();
  const mine = generation;
  const emit = (patch: Partial<ICheckState>) => {
    if (mine === generation) publish(patch);
  };
  stopRequested = false;
  emit({ running: true, done: 0, total: 0 });

  const cacheFile = tm !== undefined ? path.join(tm.root, "files-check.json") : undefined;
  let cache: Record<string, ICacheEntry> = {};
  if (cacheFile !== undefined) {
    try {
      const parsed = JSON.parse(await readFile(cacheFile, "utf8"));
      if (parsed?.version === CACHE_VERSION) cache = parsed.entries ?? {};
    } catch {
      cache = {};
    }
  }

  const mods = st.persistent.mods[ctx.gameId] ?? {};
  const enabled = Object.keys(profile.modState ?? {}).filter(
    (id) => profile.modState[id]?.enabled && mods[id]?.installationPath !== undefined,
  );
  const jobs: Array<{ modId: string; root: string; rel: string }> = [];
  for (const modId of enabled) {
    const root = path.join(staging, mods[modId].installationPath);
    for (const rel of await walk(root)) jobs.push({ modId, root, rel });
    await tick();
  }
  emit({ total: jobs.length });

  const next: Record<string, ICacheEntry> = {};
  let changed = false;
  const issues: IIssueRow[] = [];
  for (let i = 0; i < jobs.length; i++) {
    if (stopRequested || mine !== generation) break;
    const { modId, root, rel } = jobs[i];
    const abs = path.join(root, rel);
    try {
      const s = await stat(abs);
      let entry = cache[abs];
      if (entry === undefined || entry.size !== s.size || entry.mtime !== s.mtimeMs) {
        const found = checkFile(rel, await readHead(abs), s.size);
        entry = { size: s.size, mtime: s.mtimeMs, issue: found };
        changed = true;
      }
      next[abs] = entry;
      if (entry.issue !== undefined) issues.push({ modId, relPath: rel, issue: entry.issue });
    } catch {
      // fichier retiré pendant la vérification
    }
    if (i % 200 === 199) {
      emit({ done: i + 1, issues: [...issues] });
      await tick();
    }
  }

  if (mine !== generation) return state;
  const stopped = stopRequested;
  if (
    cacheFile !== undefined &&
    !stopped &&
    (changed || Object.keys(next).length !== Object.keys(cache).length)
  ) {
    await mkdir(path.dirname(cacheFile), { recursive: true }).catch(() => undefined);
    await writeFile(cacheFile, JSON.stringify({ version: CACHE_VERSION, entries: next })).catch(
      (err: unknown) =>
        log("warn", "résultat de la vérification non gardé", {
          error: err instanceof Error ? err.message : JSON.stringify(err),
        }),
    );
  }
  // ce qui fait planter d'abord
  issues.sort(
    (a, b) =>
      Number(a.issue.level !== "crash") - Number(b.issue.level !== "crash") ||
      a.relPath.localeCompare(b.relPath),
  );
  publish({
    running: false,
    done: jobs.length,
    issues,
    finished: stopped ? state.finished : Date.now(),
    checked: stopped ? state.checked : jobs.length,
    mods: stopped ? state.mods : enabled.length,
    ms: stopped ? state.ms : Date.now() - t0,
  });
  log("info", "vérification des fichiers", {
    files: jobs.length,
    issues: issues.length,
    ms: Date.now() - t0,
    stopped,
  });
  if (again && mine === generation) {
    again = false;
    return runCheck(api);
  }
  return state;
}
