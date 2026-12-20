/**
 * Suppression de téléchargements terminés en nombre. L'événement « remove-download » de Vortex
 * traite une archive à la fois et, pour chacune, parcourt toute la liste pour savoir si une autre
 * fiche partage le fichier : sur 20 000 archives, cela fait des centaines de millions de
 * comparaisons et 40 000 mises à jour de l'état, et l'appli se fige. Ici, le partage est calculé
 * une seule fois, les fichiers sont effacés seize à la fois et les fiches retirées par paquets.
 * Même résultat que l'événement : le fichier part s'il n'est plus utilisé, puis la fiche.
 */
import { rm } from "node:fs/promises";
import * as path from "node:path";

import { clearDownloadCheckpoint } from "@/actions/downloads";
import { removeDownload } from "@/extensions/download_management/actions/state";
import { downloadPathForGame } from "@/extensions/download_management/selectors";
import type { IDownload } from "@/extensions/download_management/types/IDownload";
import { knownGames } from "@/extensions/gamemode_management/selectors";
import { convertGameIdReverse } from "@/extensions/nexus_integration/util/convertGameId";
import { activeGameId } from "@/extensions/profile_management/selectors";
import { log } from "@/logging";
import type { IExtensionApi } from "@/types/IExtensionContext";
import { batchDispatch } from "@/util/util";

const RUNNING = new Set(["init", "started"]);
const PARALLEL = 16;

export async function removeDownloads(
  api: IExtensionApi,
  ids: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const state = api.getState();
  const files: Record<string, IDownload> = state.persistent.downloads.files ?? {};
  const games = knownGames(state);
  const fallbackGame = activeGameId(state);

  // dossier de chaque jeu, calculé une fois
  const folders = new Map<string, string>();
  const archiveOf = (dl: IDownload): string | undefined => {
    if (!dl.localPath) return undefined;
    const raw: string | undefined = dl.game?.[0] ?? fallbackGame;
    if (raw === undefined) return undefined;
    const gameId: string = convertGameIdReverse(games, raw) || raw;
    let folder = folders.get(gameId);
    if (folder === undefined) {
      folder = downloadPathForGame(state, gameId);
      folders.set(gameId, folder);
    }
    return path.join(folder, dl.localPath);
  };

  const removing = ids.filter((id) => files[id] !== undefined && !RUNNING.has(files[id].state));
  const removingSet = new Set(removing);

  // une archive qu'une fiche gardée utilise encore reste sur le disque
  const kept = new Set<string>();
  for (const [id, dl] of Object.entries(files)) {
    if (removingSet.has(id)) continue;
    const archive = archiveOf(dl);
    if (archive !== undefined) kept.add(archive);
  }
  const archiveById = new Map<string, string>();
  for (const id of removing) {
    const archive = archiveOf(files[id]);
    if (archive !== undefined && !kept.has(archive)) archiveById.set(id, archive);
  }

  const toDelete = [...new Set(archiveById.values())];
  const failed = new Set<string>();
  let next = 0;
  let done = 0;
  const worker = async (): Promise<void> => {
    while (next < toDelete.length) {
      const archive = toDelete[next++];
      try {
        await rm(archive, { force: true });
      } catch (err) {
        failed.add(archive);
        log("warn", "failed to delete archive", { archive, error: (err as Error).message });
      }
      done += 1;
      if (done % 100 === 0 || done === toDelete.length) onProgress?.(done, toDelete.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, toDelete.length) }, worker));

  // une fiche dont le fichier n'a pas pu partir reste, comme avec l'événement de Vortex
  const removed = removing.filter((id) => {
    const archive = archiveById.get(id);
    return archive === undefined || !failed.has(archive);
  });
  batchDispatch(
    api.store,
    removed.flatMap((id) => [clearDownloadCheckpoint(id), removeDownload(id)]),
  );
  return removed.length;
}
