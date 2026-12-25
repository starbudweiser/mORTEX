import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { readSaveContents } from "./essContents";

const SAVES = path.resolve(
  __dirname,
  "../../../../../../extensions/gamebryo-savegame-management/test/saves",
);

describe("readSaveContents", () => {
  it("lit les plugins et les scripts d'une sauvegarde SE", () => {
    const contents = readSaveContents(readFileSync(path.join(SAVES, "skyrimse/skyrimse_2.ess")));
    expect(contents).toBeDefined();
    expect(contents!.plugins[0]).toBe("Skyrim.esm");
    expect(contents!.scripts.ReferenceAlias).toBe(9114);
    expect(contents!.scripts.ObjectReference).toBe(5257);
    expect(Object.keys(contents!.scripts).length).toBe(5163);
  });

  it("rend undefined pour une sauvegarde de Skyrim d'origine", () => {
    expect(readSaveContents(readFileSync(path.join(SAVES, "skyrim/skyrim_1.ess")))).toBeUndefined();
  });

  it("rend undefined pour une sauvegarde tronquée, sans lever d'erreur", () => {
    const file = readFileSync(path.join(SAVES, "skyrimse/skyrimse_1.ess"));
    expect(readSaveContents(file.subarray(0, file.length / 2))).toBeUndefined();
  });
});
