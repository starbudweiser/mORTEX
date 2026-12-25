/**
 * mORTEX : « le jeu a figé ? ». Un gel ne laisse pas de journal de crash : on montre les
 * dernières lignes des journaux écrits pendant la dernière partie (SKSE, plugins SKSE, Papyrus).
 * Lecture seule.
 */
import { open, readdir, stat } from "node:fs/promises";
import * as path from "node:path";

import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import { iniFiles } from "@/extensions/ini_prep/gameSupport";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { activeGameId, activeProfile } from "@/util/selectors";

import { readPlays } from "../usePlays";

export interface ILogTail {
  name: string;
  path: string;
  mtime: number;
  lines: string[];
}

export interface IFreezeLogs {
  /** début de la dernière partie connue ; sans elle, on prend les journaux les plus récents */
  since?: number;
  logs: ILogTail[];
  /** aucun journal Papyrus : la journalisation est souvent désactivée */
  papyrus: boolean;
}

const TAIL_BYTES = 8192;

/** les dernières lignes non vides d'un texte */
export function lastLines(text: string, n: number): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l !== "")
    .slice(-n);
}

async function tail(file: string): Promise<string> {
  const h = await open(file, "r");
  try {
    const { size } = await h.stat();
    const start = Math.max(0, size - TAIL_BYTES);
    const buf = Buffer.alloc(size - start);
    await h.read(buf, 0, buf.length, start);
    return buf.toString("utf8");
  } finally {
    await h.close();
  }
}

export async function freezeLogs(api: IExtensionApi): Promise<IFreezeLogs | undefined> {
  const state: IState = api.getState();
  const gameId = activeGameId(state);
  const profile = activeProfile(state);
  const discovery = gameId !== undefined ? discoveryByGame(state, gameId) : undefined;
  if (gameId === undefined || discovery?.path === undefined) return undefined;
  let gameDocs: string;
  try {
    gameDocs = path.dirname(iniFiles(gameId, discovery)[0]);
  } catch {
    return undefined;
  }
  const since = profile !== undefined ? readPlays()[profile.id] : undefined;
  const dirs = [
    path.join(gameDocs, "SKSE"),
    path.join(path.dirname(gameDocs), "Skyrim.INI", "SKSE"),
    path.join(gameDocs, "Logs", "Script"),
  ];
  const found: Array<{ file: string; mtime: number; papyrus: boolean }> = [];
  for (const [i, dir] of dirs.entries()) {
    for (const n of await readdir(dir).catch(() => [] as string[])) {
      // les journaux de Crash Logger sont traités par sKYCRASH ; les anciens Papyrus sont .1, .2…
      if (!/\.log$/i.test(n) || /^crash/i.test(n) || /^papyrus\.[1-9]/i.test(n)) continue;
      const file = path.join(dir, n);
      const mtime = (await stat(file).catch(() => undefined))?.mtimeMs;
      if (mtime !== undefined) found.push({ file, mtime, papyrus: i === 2 });
    }
  }
  const recent = found
    .filter((f) => since === undefined || f.mtime >= since)
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, 6);
  const logs: ILogTail[] = [];
  for (const f of recent) {
    const lines = lastLines(await tail(f.file).catch(() => ""), 6);
    if (lines.length > 0) {
      logs.push({ name: path.basename(f.file), path: f.file, mtime: f.mtime, lines });
    }
  }
  return { since, logs, papyrus: found.some((f) => f.papyrus) };
}
