import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const versions: Record<string, number[]> = {};
vi.mock("../skse", () => ({
  readPe: async (file: string) => {
    const text = await readFile(file, "utf8");
    const v = versions[text];
    return v === undefined ? undefined : { fileVersion: v };
  },
}));

import {
  filesToRestore,
  gameFiles,
  keepVersion,
  listVersions,
  parseManifest,
  readGameNow,
  restoreVersion,
  setSteamAutoUpdate,
} from "./gameVersions";

let dir: string;
let game: string;
let root: string;

const put = async (rel: string, text: string) => {
  await mkdir(path.dirname(path.join(game, rel)), { recursive: true });
  await writeFile(path.join(game, rel), text);
};

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "mortex-versions-"));
  game = path.join(dir, "steamapps", "common", "Skyrim Special Edition");
  root = path.join(dir, "tm", "skyrimse");
  versions["exe-1170"] = [1, 6, 1170, 0];
  versions["exe-1179"] = [1, 6, 1179, 0];
  await put("SkyrimSE.exe", "exe-1170");
  await put("steam_api64.dll", "steam-a");
  await put("Skyrim.ccc", "ccBGSSSE001-Fish.esm\n");
  await put("Data/Skyrim.esm", "master");
  await put("Data/Skyrim - Textures0.bsa", "tex");
  await put("Data/ccBGSSSE001-Fish.esm", "fish");
  await put("Data/SomeMod.esp", "mod");
  await put("Data/Deployed.esm", "deployed");
  await writeFile(
    path.join(dir, "steamapps", "appmanifest_489830.acf"),
    '"AppState"\n{\n\t"appid"\t\t"489830"\n\t"buildid"\t\t"13189953"\n\t"AutoUpdateBehavior"\t\t"0"\n}\n',
  );
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("gameVersions", () => {
  it("keeps only the game's own files, never deployed or mod files", async () => {
    const deployed = new Set([path.join(game, "Data/Deployed.esm").toLowerCase()]);
    const rels = (await gameFiles(game, deployed)).map((f) => f.rel).sort();
    expect(rels).toEqual([
      "Data/Skyrim - Textures0.bsa",
      "Data/Skyrim.esm",
      "Data/ccBGSSSE001-Fish.esm",
      "Skyrim.ccc",
      "SkyrimSE.exe",
      "steam_api64.dll",
    ]);
  });

  it("reads the version, the Steam build and the update setting", async () => {
    const now = await readGameNow(game);
    expect(now.version).toBe("1.6.1170");
    expect(now.steam).toBe(true);
    expect(now.build).toBe("13189953");
    expect(now.autoUpdate).toBe("always");
    expect(now.exeSha).toMatch(/^[0-9a-f]{64}$/);
  });

  it("keeps one copy per exe and counts good games", async () => {
    const first = await keepVersion(root, game, new Set(), "auto", 1000);
    expect(first?.created).toBe(true);
    const again = await keepVersion(root, game, new Set(), "auto", 2000);
    expect(again?.created).toBe(false);
    const list = await listVersions(root);
    expect(list).toHaveLength(1);
    expect(list[0].plays).toBe(2);
    expect(list[0].lastGood).toBe(2000);
    expect(list[0].version).toBe("1.6.1170");
  });

  it("puts back only the files that differ, and checks the exe", async () => {
    const kept = (await keepVersion(root, game, new Set(), "manual"))!.version;
    // Steam remplace l'exe et une DLL
    await put("SkyrimSE.exe", "exe-1179");
    await put("steam_api64.dll", "steam-b");
    const diff = (await filesToRestore(root, kept, game)).map((f) => f.rel).sort();
    expect(diff).toEqual(["SkyrimSE.exe", "steam_api64.dll"]);
    await restoreVersion(root, kept, game);
    expect(await readFile(path.join(game, "SkyrimSE.exe"), "utf8")).toBe("exe-1170");
    expect(await readFile(path.join(game, "steam_api64.dll"), "utf8")).toBe("steam-a");
    expect(await readFile(path.join(game, "Data/SomeMod.esp"), "utf8")).toBe("mod");
    expect(await filesToRestore(root, kept, game)).toEqual([]);
  });

  it("switches Steam to update at launch only and keeps a backup", async () => {
    const manifest = path.join(dir, "steamapps", "appmanifest_489830.acf");
    const before = await readFile(manifest, "utf8");
    await setSteamAutoUpdate(manifest, "launch");
    const after = await readFile(manifest, "utf8");
    expect(parseManifest(after).autoUpdate).toBe("launch");
    expect(after.replace('"1"', '"0"')).toBe(before);
    expect(await readFile(`${manifest}.mortex_backup`, "utf8")).toBe(before);
  });
});
