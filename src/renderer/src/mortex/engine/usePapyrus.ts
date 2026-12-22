/**
 * Scripts Papyrus du jeu actif, relus par pex (outil facultatif, voir pex.ts) : les avertissements
 * des scripts de mods, et les scripts que deux mods activés fournissent en deux versions.
 * Recalculé quand le jeu change, après un déploiement, et à la demande.
 */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { useCallback, useEffect, useState } from "react";
import { useSelector, useStore } from "react-redux";

import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import { installPathForGame } from "@/extensions/mod_management/selectors";
import type { IState } from "@/types/IState";
import { activeGameId, activeProfile } from "@/util/selectors";

import { archiveOf, auditData, type IPexFinding, modFindings, pexInstalled } from "./pex";
import { modLabel } from "./useHomeData";
import { findModProvider, type IModProvider } from "./useModProvider";

export const PAPYRUS_GAMES = new Set(["skyrimse"]);
export const PAPYRUS_CHANGED_EVENT = "mortex-papyrus-changed";

export interface IScriptRow {
  /** nom du script, tel que pex le donne */
  object: string;
  /** archive qui le contient, ou undefined pour un fichier lâche de Data/Scripts */
  archive?: string;
  provider?: IModProvider;
  findings: IPexFinding[];
}

export interface IScriptCopy {
  modId: string;
  label: string;
  file: string;
}

export interface IScriptConflict {
  /** nom du fichier, en minuscules (« widadbodycleanupscript.pex ») */
  name: string;
  /** la copie déployée dans le jeu */
  winner: IScriptCopy;
  /** les copies écrasées, différentes de celle du jeu */
  losers: IScriptCopy[];
}

export interface IPapyrusView {
  installed: boolean;
  dataDir?: string;
  /** scripts relus (jeu et mods) */
  total?: number;
  scripts: IScriptRow[];
  conflicts: IScriptConflict[];
  error?: string;
}

const NONE: IPapyrusView = { installed: false, scripts: [], conflicts: [] };

const sha = async (file: string) =>
  createHash("sha256")
    .update(await readFile(file))
    .digest("hex");

/** Scripts lâches que plusieurs mods activés fournissent avec un contenu différent. */
export async function scriptConflicts(state: IState, dataDir: string): Promise<IScriptConflict[]> {
  const gameId = activeGameId(state);
  const profile = activeProfile(state);
  const staging = installPathForGame(state, gameId);
  const mods = state.persistent.mods[gameId] ?? {};
  const byName = new Map<string, IScriptCopy[]>();
  for (const mod of Object.values(mods)) {
    if (mod.installationPath === undefined || profile?.modState?.[mod.id]?.enabled !== true)
      continue;
    const root = path.join(staging, mod.installationPath);
    let scriptsDir: string | undefined;
    try {
      scriptsDir = (await readdir(root)).find((n) => n.toLowerCase() === "scripts");
    } catch {
      continue;
    }
    if (scriptsDir === undefined) continue;
    let files: string[];
    try {
      files = await readdir(path.join(root, scriptsDir));
    } catch {
      continue;
    }
    for (const f of files) {
      if (!f.toLowerCase().endsWith(".pex")) continue;
      const key = f.toLowerCase();
      const list = byName.get(key) ?? [];
      list.push({ modId: mod.id, label: modLabel(mod), file: path.join(root, scriptsDir, f) });
      byName.set(key, list);
    }
  }
  const deployedDir = path.join(dataDir, "Scripts");
  let deployed: string[] = [];
  try {
    deployed = await readdir(deployedDir);
  } catch {
    // pas de scripts lâches
  }
  const conflicts: IScriptConflict[] = [];
  for (const [name, copies] of byName) {
    if (copies.length < 2) continue;
    const real = deployed.find((n) => n.toLowerCase() === name);
    if (real === undefined) continue;
    const live = await sha(path.join(deployedDir, real));
    const hashes = await Promise.all(copies.map((c) => sha(c.file)));
    const winnerIdx = hashes.indexOf(live);
    if (winnerIdx < 0) continue;
    const losers = copies.filter((_, i) => hashes[i] !== live);
    if (losers.length === 0) continue;
    conflicts.push({ name, winner: copies[winnerIdx]!, losers });
  }
  return conflicts.sort((a, b) => a.name.localeCompare(b.name));
}

export async function papyrusView(state: IState): Promise<IPapyrusView> {
  const gameId = activeGameId(state);
  const gamePath = gameId === undefined ? undefined : discoveryByGame(state, gameId)?.path;
  if (gamePath === undefined || !PAPYRUS_GAMES.has(gameId)) return NONE;
  if (!pexInstalled()) return NONE;
  const dataDir = path.join(gamePath, "Data");
  try {
    const { findings, total } = await auditData(dataDir);
    const kept = modFindings(findings);
    const rows = new Map<string, IScriptRow>();
    for (const f of kept) {
      const archive = archiveOf(f.file);
      const key = `${archive ?? ""}|${f.object.toLowerCase()}`;
      const row = rows.get(key) ?? { object: f.object, archive, findings: [] };
      row.findings.push(f);
      rows.set(key, row);
    }
    const scripts = [...rows.values()];
    for (const row of scripts) {
      row.provider = await findModProvider(
        state,
        row.archive ?? path.join("Scripts", `${row.object}.pex`),
      );
    }
    scripts.sort(
      (a, b) =>
        Number(b.findings.some((f) => f.severity === "error")) -
          Number(a.findings.some((f) => f.severity === "error")) ||
        a.object.localeCompare(b.object),
    );
    const conflicts = await scriptConflicts(state, dataDir);
    return { installed: true, dataDir, total, scripts, conflicts };
  } catch (err) {
    return {
      installed: true,
      dataDir,
      scripts: [],
      conflicts: [],
      error: err instanceof Error ? err.message : JSON.stringify(err),
    };
  }
}

export function usePapyrus(): { view?: IPapyrusView; refresh: () => void } {
  const store = useStore<IState>();
  const gameId = useSelector((state: IState) => activeGameId(state));
  const gamePath = useSelector((state: IState) =>
    gameId === undefined ? undefined : discoveryByGame(state, gameId)?.path,
  );
  const lastDeploy = useSelector(
    (state: IState) =>
      (state.persistent as unknown as { deployment?: { needToDeploy?: Record<string, boolean> } })
        .deployment?.needToDeploy?.[gameId ?? ""],
  );
  const [view, setView] = useState<IPapyrusView>();
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    const onChange = () => refresh();
    window.addEventListener(PAPYRUS_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(PAPYRUS_CHANGED_EVENT, onChange);
  }, [refresh]);

  useEffect(() => {
    if (gamePath === undefined || gameId === undefined || !PAPYRUS_GAMES.has(gameId)) {
      setView(undefined);
      return undefined;
    }
    let live = true;
    void papyrusView(store.getState()).then(
      (next) => live && setView(next),
      () => live && setView(undefined),
    );
    return () => {
      live = false;
    };
  }, [store, gamePath, gameId, lastDeploy, tick]);

  return { view, refresh };
}
