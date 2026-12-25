import { link, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import type { IMod } from "@/extensions/mod_management/types/IMod";

import { allocatedBytes, classifyDownloads, isListable } from "./diskUsage";

const mod = (id: string, archiveId?: string): IMod =>
  ({
    id,
    archiveId,
    state: "installed",
    type: "",
    installationPath: id,
    attributes: { name: id },
  }) as IMod;
const dl = (modId: number, fileId: number) => ({
  localPath: `${modId}-${fileId}.7z`,
  game: ["skyrimse"],
  modInfo: { nexus: { ids: { modId, fileId } } },
});

let dir: string | undefined;
afterEach(async () => {
  if (dir !== undefined) await rm(dir, { recursive: true, force: true });
});

describe("disk usage", () => {
  it("classifies downloads: used, old version, orphan", () => {
    const kinds = classifyDownloads(
      {
        a: dl(1, 10),
        b: dl(1, 20),
        c: dl(2, 5),
        d: { localPath: "loose.zip", game: ["skyrimse"] },
      },
      { lux: mod("lux", "b") },
    );
    expect(kinds.get("b")).toEqual({ kind: "used" });
    expect(kinds.get("a")).toEqual({ kind: "old", replacedBy: "lux" });
    expect(kinds.get("c")).toEqual({ kind: "orphan" });
    expect(kinds.get("d")).toEqual({ kind: "orphan" });
  });

  it("never lists an unfinished download", () => {
    const d = { localPath: "a.7z", game: ["skyrimse"] };
    expect(isListable({ ...d, state: "finished" }, "skyrimse")).toBe(true);
    expect(isListable({ ...d, state: "started" }, "skyrimse")).toBe(false);
    expect(isListable({ ...d, state: "paused" }, "skyrimse")).toBe(false);
  });

  it("counts hard-linked files once", async () => {
    dir = await mkdtemp(path.join(tmpdir(), "mortex-disk-"));
    await mkdir(path.join(dir, "a"));
    await writeFile(path.join(dir, "a", "big.bin"), Buffer.alloc(256 * 1024, 1));
    await link(path.join(dir, "a", "big.bin"), path.join(dir, "a", "same.bin"));
    const bytes = await allocatedBytes(path.join(dir, "a"));
    expect(bytes).toBeGreaterThanOrEqual(256 * 1024);
    expect(bytes).toBeLessThan(2 * 256 * 1024);
  });
});
