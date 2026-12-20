import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { beforeAll, describe, expect, it, vi } from "vitest";

import type * as DownloadsModule from "./downloads";

// un dossier de téléchargements jetable : aucune vraie archive n'est touchée
const root = mkdtempSync(path.join(os.tmpdir(), "mortex-downloads-"));
const dispatched: Array<{ type: string; payload: { id: string } }> = [];

vi.mock("@/extensions/download_management/selectors", () => ({
  downloadPathForGame: (_state: unknown, gameId: string) => path.join(root, gameId),
}));
vi.mock("@/extensions/gamemode_management/selectors", () => ({ knownGames: () => [] }));
vi.mock("@/extensions/nexus_integration/util/convertGameId", () => ({
  convertGameIdReverse: (_games: unknown, id: string) => id,
}));
vi.mock("@/extensions/profile_management/selectors", () => ({ activeGameId: () => "skyrimse" }));
vi.mock("@/logging", () => ({ log: () => undefined }));
vi.mock("@/util/util", () => ({
  batchDispatch: (_store: unknown, actions: Array<{ type: string; payload: { id: string } }>) =>
    dispatched.push(...actions),
}));

function archive(game: string, name: string): string {
  mkdirSync(path.join(root, game), { recursive: true });
  const file = path.join(root, game, name);
  writeFileSync(file, "x");
  return file;
}

describe("removeDownloads", () => {
  let removeDownloads: typeof DownloadsModule.removeDownloads;

  beforeAll(async () => {
    ({ removeDownloads } = await import("./downloads.js"));
  });

  it("efface les archives, garde celles qu'une autre fiche utilise et laisse les téléchargements en cours", async () => {
    const a = archive("skyrimse", "a.7z");
    const shared = archive("skyrimse", "shared.7z");
    const running = archive("skyrimse", "running.7z");
    const other = archive("fallout4", "a.7z");
    const files = {
      a: { state: "finished", localPath: "a.7z", game: ["skyrimse"] },
      s1: { state: "finished", localPath: "shared.7z", game: ["skyrimse"] },
      s2: { state: "finished", localPath: "shared.7z", game: ["skyrimse"] },
      run: { state: "started", localPath: "running.7z", game: ["skyrimse"] },
      fo: { state: "finished", localPath: "a.7z", game: ["fallout4"] },
      nogame: { state: "failed", localPath: "absent.7z" },
    };
    const api = {
      getState: () => ({ persistent: { downloads: { files } } }),
      store: {},
    } as never;

    const progress: number[] = [];
    const removed = await removeDownloads(api, ["a", "s1", "run", "nogame", "unknown"], (done) =>
      progress.push(done),
    );

    // a et nogame partent ; s1 part aussi mais son archive reste (s2 l'utilise) ; run est en cours
    expect(removed).toBe(3);
    expect(existsSync(a)).toBe(false);
    expect(existsSync(shared)).toBe(true);
    expect(existsSync(running)).toBe(true);
    expect(existsSync(other)).toBe(true);
    const removedIds = dispatched
      .filter((action) => action.type === "REMOVE_DOWNLOAD")
      .map((action) => action.payload.id)
      .sort();
    expect(removedIds).toEqual(["a", "nogame", "s1"]);
    expect(progress.at(-1)).toBe(2);
  });
});
