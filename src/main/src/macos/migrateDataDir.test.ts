import { lstatSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { migrateDataDir } from "./migrateDataDir";

describe("migrateDataDir", () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(path.join(os.tmpdir(), "mortex-datadir-"));
  });

  const seed = (dir: string, text: string) => {
    mkdirSync(path.join(root, dir), { recursive: true });
    writeFileSync(path.join(root, dir, "startup.json"), text);
  };
  const read = (dir: string) => readFileSync(path.join(root, dir, "startup.json"), "utf8");

  it("renames the legacy folder and leaves a link, once", () => {
    seed("Vortex", "old");
    expect(migrateDataDir(root)).toBe(path.join(root, "mORTEX"));
    expect(migrateDataDir(root)).toBe(path.join(root, "mORTEX"));
    expect(lstatSync(path.join(root, "Vortex")).isSymbolicLink()).toBe(true);
    expect(read("Vortex")).toBe("old");
    expect(read("mORTEX")).toBe("old");
  });

  it("keeps the legacy folder when both exist", () => {
    seed("Vortex", "old");
    seed("mORTEX", "new");
    expect(migrateDataDir(root)).toBe(path.join(root, "Vortex"));
    expect(read("mORTEX")).toBe("new");
  });

  it("uses mORTEX on a fresh install", () => {
    expect(migrateDataDir(root)).toBe(path.join(root, "mORTEX"));
  });
});
