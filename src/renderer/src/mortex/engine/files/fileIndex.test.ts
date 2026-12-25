import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const bsaContents: Record<string, Array<{ name: string; size: number }>> = {};
vi.mock("@/extensions/ini_editor/bsaRead", () => ({
  listBsaEntries: async (file: string) => {
    const list = bsaContents[path.basename(file)];
    if (list === undefined) throw new Error("pas une archive");
    return list;
  },
}));

import {
  activePlugins,
  buildFileIndex,
  iniArchiveValues,
  loadedArchives,
  searchFiles,
  isSafeRel,
} from "./fileIndex";

let dir: string;
let data: string;

const put = async (rel: string, text = "x") => {
  await mkdir(path.dirname(path.join(data, rel)), { recursive: true });
  await writeFile(path.join(data, rel), text);
};

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "mortex-files-"));
  data = path.join(dir, "Data");
  await put("Skyrim - Textures3.bsa", "bsa");
  await put("Skyland.bsa", "bsa");
  await put("Skyland.esp");
  await put("textures/landscape/Dirt02.dds");
  await put("meshes/actors/character/character assets/skeleton.nif");
  bsaContents["Skyrim - Textures3.bsa"] = [
    { name: "textures\\landscape\\dirt02.dds", size: 1400 },
    { name: "textures\\landscape\\riverbed01.dds", size: 900 },
  ];
  bsaContents["Skyland.bsa"] = [
    { name: "textures\\landscape\\dirt02.dds", size: 10700 },
    { name: "textures\\landscape\\riverbed01.dds", size: 5000 },
  ];
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("fileIndex", () => {
  it("puts the loose winner first, then losing mods, then archives from last loaded", async () => {
    const idx = await buildFileIndex({
      dataPath: data,
      deployed: new Map([
        [path.join(data, "textures/landscape/dirt02.dds").toLowerCase(), "noble"],
      ]),
      looseOwners: new Map([["textures/landscape/dirt02.dds", new Set(["noble", "majestic"])]]),
      archives: ["Skyrim - Textures3.bsa", "Skyland.bsa"],
      archiveOwner: new Map([["skyland.bsa", "skyland"]]),
    });
    const dirt = idx.files.find((f) => f.key === "textures/landscape/dirt02.dds")!;
    expect(dirt.path).toBe("textures/landscape/Dirt02.dds");
    expect(dirt.sources.map((s) => s.modId ?? s.archive)).toEqual([
      "noble",
      "majestic",
      "skyland",
      "Skyrim - Textures3.bsa",
    ]);
    // sans fichier libre, la dernière archive chargée gagne
    const river = idx.files.find((f) => f.key === "textures/landscape/riverbed01.dds")!;
    expect(river.sources[0]).toMatchObject({ kind: "bsa", archive: "Skyland.bsa", size: 5000 });
    expect(idx.conflicts).toBe(2);
    expect(idx.dirs.get("textures/landscape")?.files).toHaveLength(2);
    expect(idx.dirs.get("textures")?.total).toBe(2);
    // les archives elles-mêmes et les plugins ne sont pas listés comme fichiers du jeu
    expect(idx.files.some((f) => f.key.endsWith(".bsa"))).toBe(false);
  });

  it("finds files by name or path, names that start with the query first", async () => {
    const idx = await buildFileIndex({
      dataPath: data,
      deployed: new Map(),
      looseOwners: new Map(),
      archives: [],
      archiveOwner: new Map(),
    });
    expect(searchFiles(idx, "skeleton", "all").hits.map((f) => f.key)).toEqual([
      "meshes/actors/character/character assets/skeleton.nif",
    ]);
    expect(searchFiles(idx, "landscape\\dirt", "all").total).toBe(1);
    expect(searchFiles(idx, "dirt", "bsa").total).toBe(0);
  });

  it("orders archives like the game: INI lists, then plugins in load order", async () => {
    await writeFile(
      path.join(dir, "Skyrim_Default.ini"),
      "[Archive]\nsResourceArchiveList=Skyrim - Misc.bsa\nsResourceArchiveList2=Skyrim - Textures3.bsa, Nope.bsa\n",
    );
    await writeFile(path.join(dir, "plugins.txt"), "# comment\n*Skyland.esp\nDisabled.esp\n");
    const plugins = await activePlugins(path.join(dir, "plugins.txt"), ["Skyrim.esm"]);
    expect(plugins).toEqual(["Skyrim.esm", "Skyland.esp"]);
    const archives = await loadedArchives(data, [path.join(dir, "Skyrim_Default.ini")], plugins);
    expect(archives).toEqual(["Skyrim - Textures3.bsa", "Skyland.bsa"]);
    expect(iniArchiveValues("[Display]\nsResourceArchiveList=x\n")).toEqual({});
  });
});

describe("isSafeRel", () => {
  it("rejects paths that leave the folder", () => {
    expect(isSafeRel("textures/a.dds")).toBe(true);
    for (const bad of ["../a", "textures/../../a", "/etc/a", "c:/a", "a//b"]) {
      expect(isSafeRel(bad)).toBe(false);
    }
  });
});
