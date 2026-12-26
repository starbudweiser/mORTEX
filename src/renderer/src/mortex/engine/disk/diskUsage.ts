/**
 * mORTEX : espace disque du jeu actif. La place réellement prise (blocs alloués, liens en dur
 * comptés une fois) des mods, actifs ou désactivés dans tous les profils, et des téléchargements,
 * rangés en familles avec leur règle : téléchargements orphelins (aucun mod installé n'en vient)
 * et anciennes versions (même mod Nexus, un fichier plus récent installé). Rien n'est supprimé ici.
 */
import { lstat, readdir, statfs } from "node:fs/promises";
import * as path from "node:path";

import { downloadPathForGame } from "@/extensions/download_management/selectors";
import { installPathForGame } from "@/extensions/mod_management/selectors";
import type { IMod } from "@/extensions/mod_management/types/IMod";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { activeGameId } from "@/util/selectors";

import { modLabel } from "../useHomeData";

const PARALLEL = 32;

/** blocs alloués sous `dir`, en ne comptant chaque inode qu'une fois */
export async function allocatedBytes(dir: string, seen = new Set<string>()): Promise<number> {
  let total = 0;
  const st = await lstat(dir).catch(() => undefined);
  if (st === undefined) return 0;
  const key = `${st.dev}:${st.ino}`;
  if (seen.has(key)) return 0;
  seen.add(key);
  total += st.blocks * 512;
  if (!st.isDirectory()) return total;
  const names = await readdir(dir).catch(() => [] as string[]);
  // par paquets : une lecture après l'autre prend des dizaines de secondes sur un gros dossier
  for (let i = 0; i < names.length; i += PARALLEL) {
    const sizes = await Promise.all(
      names.slice(i, i + PARALLEL).map((n) => allocatedBytes(path.join(dir, n), seen)),
    );
    for (const s of sizes) total += s;
  }
  return total;
}

export interface IDiskMod {
  id: string;
  name: string;
  bytes: number;
  enabled: boolean;
}

export interface IDiskDownload {
  id: string;
  name: string;
  path: string;
  bytes: number;
  kind: "used" | "orphan" | "old";
  /** pour une ancienne version : le nom du mod installé qui la remplace */
  replacedBy?: string;
}

export interface IDiskUsage {
  volume: string;
  free: number;
  mods: IDiskMod[];
  downloads: IDiskDownload[];
  activeBytes: number;
  disabledBytes: number;
  downloadBytes: number;
  orphanBytes: number;
  oldBytes: number;
}

interface IDownloadLike {
  state?: string;
  localPath?: string;
  game?: string[];
  size?: number;
  fileTime?: number;
  modInfo?: { nexus?: { ids?: { modId?: number | string; fileId?: number | string } } };
}

/** un téléchargement en cours, en pause ou raté n'est jamais proposé à la Corbeille */
export function isListable(d: IDownloadLike, gameId: string): boolean {
  return d.state === "finished" && d.localPath !== undefined && (d.game ?? []).includes(gameId);
}

const nexusIds = (d: IDownloadLike) => {
  const ids = d.modInfo?.nexus?.ids;
  return ids?.modId !== undefined
    ? { modId: String(ids.modId), fileId: Number(ids.fileId ?? 0) }
    : undefined;
};

/**
 * Familles des téléchargements : utilisé (un mod installé en vient), ancienne version (pas
 * installé, mais un téléchargement plus récent du même mod Nexus l'est), orphelin (le reste).
 */
export function classifyDownloads(
  downloads: Record<string, IDownloadLike>,
  mods: Record<string, IMod>,
  /** archives dont un mod d'un autre jeu vient : utilisées aussi */
  usedElsewhere: ReadonlySet<string> = new Set(),
): Map<string, { kind: IDiskDownload["kind"]; replacedBy?: string }> {
  const installedFrom = new Map<string, IMod>();
  for (const m of Object.values(mods)) {
    if (m.archiveId !== undefined) installedFrom.set(m.archiveId, m);
  }
  // pour chaque mod Nexus, le plus récent des fichiers installés
  const newestInstalled = new Map<string, { fileId: number; mod: IMod }>();
  for (const [id, d] of Object.entries(downloads)) {
    const mod = installedFrom.get(id);
    const ids = nexusIds(d);
    if (mod === undefined || ids === undefined) continue;
    const known = newestInstalled.get(ids.modId);
    if (known === undefined || ids.fileId > known.fileId) {
      newestInstalled.set(ids.modId, { fileId: ids.fileId, mod });
    }
  }
  const out = new Map<string, { kind: IDiskDownload["kind"]; replacedBy?: string }>();
  for (const [id, d] of Object.entries(downloads)) {
    if (installedFrom.has(id) || usedElsewhere.has(id)) {
      out.set(id, { kind: "used" });
      continue;
    }
    const ids = nexusIds(d);
    const newer = ids !== undefined ? newestInstalled.get(ids.modId) : undefined;
    out.set(
      id,
      newer !== undefined && newer.fileId > (ids?.fileId ?? 0)
        ? { kind: "old", replacedBy: modLabel(newer.mod) }
        : { kind: "orphan" },
    );
  }
  return out;
}

export async function measureDisk(
  api: IExtensionApi,
  onProgress?: (done: number, total: number) => void,
): Promise<IDiskUsage | undefined> {
  const state: IState = api.getState();
  const gameId = activeGameId(state);
  if (gameId === undefined) return undefined;
  const staging = installPathForGame(state, gameId);
  if (staging === undefined) return undefined;
  const dlPath = downloadPathForGame(state, gameId);
  const mods = state.persistent.mods[gameId] ?? {};
  const profiles = Object.values(state.persistent.profiles ?? {}).filter(
    (p) => p.gameId === gameId,
  );
  const enabledSomewhere = (id: string) => profiles.some((p) => p.modState?.[id]?.enabled === true);
  const downloads = Object.fromEntries(
    Object.entries(
      (state.persistent.downloads?.files ?? {}) as Record<string, IDownloadLike>,
    ).filter(([, d]) => isListable(d, gameId)),
  );
  const usedElsewhere = new Set<string>();
  for (const [id, byId] of Object.entries(state.persistent.mods ?? {})) {
    if (id === gameId) continue;
    for (const m of Object.values(byId))
      if (m.archiveId !== undefined) usedElsewhere.add(m.archiveId);
  }
  const kinds = classifyDownloads(downloads, mods, usedElsewhere);

  const seen = new Set<string>();
  const list = Object.values(mods).filter((m) => m.installationPath !== undefined);
  const total = list.length + Object.keys(downloads).length;
  let done = 0;
  const step = () => {
    if (++done % 200 === 0 || done === total) onProgress?.(done, total);
  };
  const outMods: IDiskMod[] = [];
  for (const m of list) {
    outMods.push({
      id: m.id,
      name: modLabel(m),
      bytes: await allocatedBytes(path.join(staging, m.installationPath), seen),
      enabled: enabledSomewhere(m.id),
    });
    step();
  }
  const outDl: IDiskDownload[] = [];
  // les archives utilisées d'abord : un même fichier inscrit deux fois ne compte que chez elles
  const inUseFirst = Object.entries(downloads).sort(
    ([a], [b]) => Number(kinds.get(a)?.kind !== "used") - Number(kinds.get(b)?.kind !== "used"),
  );
  const measure = async ([id, d]: [string, IDownloadLike]) => {
    const file = path.join(dlPath, d.localPath!);
    const k = kinds.get(id) ?? { kind: "orphan" as const };
    outDl.push({
      id,
      name: d.localPath!,
      path: file,
      bytes: await allocatedBytes(file, seen),
      kind: k.kind,
      replacedBy: k.replacedBy,
    });
    step();
  };
  // d'abord les utilisés, en entier : un même fichier ne compte que chez eux
  const used = inUseFirst.filter(([id]) => kinds.get(id)?.kind === "used");
  const others = inUseFirst.filter(([id]) => kinds.get(id)?.kind !== "used");
  for (const group of [used, others]) {
    for (let i = 0; i < group.length; i += PARALLEL) {
      await Promise.all(group.slice(i, i + PARALLEL).map(measure));
    }
  }
  // une archive qu'une fiche utilisée désigne aussi n'est jamais proposée
  const usedPaths = new Set(outDl.filter((d) => d.kind === "used").map((d) => d.path));
  const listed = outDl.filter((d) => d.kind === "used" || !usedPaths.has(d.path));
  outMods.sort((a, b) => b.bytes - a.bytes);
  outDl.sort((a, b) => b.bytes - a.bytes);
  const fs = await statfs(staging).catch(() => undefined);
  const volume = /^\/Volumes\/([^/]+)/.exec(staging)?.[1] ?? "Macintosh HD";
  const sum = (xs: Array<{ bytes: number }>) => xs.reduce((s, x) => s + x.bytes, 0);
  return {
    volume,
    free: fs !== undefined ? fs.bavail * fs.bsize : 0,
    mods: outMods,
    downloads: listed.filter((d) => d.bytes > 0),
    activeBytes: sum(outMods.filter((m) => m.enabled)),
    disabledBytes: sum(outMods.filter((m) => !m.enabled)),
    downloadBytes: sum(outDl),
    orphanBytes: sum(outDl.filter((d) => d.kind === "orphan")),
    oldBytes: sum(outDl.filter((d) => d.kind === "old")),
  };
}
