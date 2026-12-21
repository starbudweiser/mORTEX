import { afterEach, describe, expect, it } from "vitest";

import { archiveName, numberWord } from "./format";

describe("archiveName", () => {
  it.each([
    ["creation_organizer-1.1.0-66329-1-1-0-1704763830.zip", "creation organizer-1.1.0"],
    ["West Wing Patch Collection-165286-1-0.7z", "West Wing Patch Collection 1.0"],
    ["USSEP-266-4-3-9c-800977.7z", "USSEP 4.3.9c"],
    ["- Skyrim 202X - 2K-68307-10-5-2-1754266901.rar", "Skyrim 202X - 2K 10.5.2"],
    [
      "WardenWood_V1.5_3D_LOD_Resources 197013 2 2026-11-04T13-55Z Ae46Wd8vW.7z",
      "WardenWood V1.5 3D LOD Resources",
    ],
    ["Skygwent 1.50 198598 1.50 2026-11-14T00-03Z 587Rq18bd.zip", "Skygwent 1.50"],
    ["SLF Hair - Rough Hair - Lite 1K-36510-2-0.7z", "SLF Hair - Rough Hair - Lite 1K 2.0"],
    ["xEdit.4.1.5f.7z", "xEdit.4.1.5f"],
    ["_Fuse00_ArmorHelga_CBBE.rar", "Fuse00 ArmorHelga CBBE"],
  ])("%s → %s", (file, name) => expect(archiveName(file)).toBe(name));
});

describe("numberWord", () => {
  afterEach(() => {
    document.documentElement.lang = "";
  });

  it.each([
    ["fr", "f", 1, "Une"],
    ["fr", "m", 1, "Un"],
    ["fr", "m", 0, "Aucun"],
    ["fr", "m", 4, "Quatre"],
    ["es", "f", 1, "Una"],
    ["es", "m", 1, "Un"],
    ["it", "f", 1, "Una"],
    ["it", "m", 1, "Un"],
    ["en", "m", 1, "One"],
  ] as const)("%s, %s, %i → %s", (lang, gender, n, expected) => {
    document.documentElement.lang = lang;
    expect(numberWord(n, gender)).toBe(expected);
  });

  it("writes « Un problème sur un plugin » for the Resolve panel's masculine nouns", () => {
    document.documentElement.lang = "fr";
    expect(`${numberWord(1, "m")} problème sur ${numberWord(1, "m").toLowerCase()} plugin`).toBe(
      "Un problème sur un plugin",
    );
  });
});
