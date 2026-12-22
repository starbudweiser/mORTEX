import { describe, expect, it } from "vitest";

import {
  archiveOf,
  functionRange,
  type IPexFinding,
  isVanillaArchive,
  lineDiff,
  modFindings,
  parseJsonLines,
  scriptCount,
} from "./pex";

const DATA = "/Games/Skyrim Special Edition/Data";
const finding = (file: string, over: Partial<IPexFinding> = {}): IPexFinding => ({
  file,
  object: "objectreference",
  state: "",
  function: "MoveToWhenUnloaded",
  line: 86,
  severity: "warning",
  rule: "none-deref-unchecked",
  message: "GetCurrentLocation() returns None",
  ...over,
});

describe("parseJsonLines", () => {
  it("lit une ligne JSON par résultat et ignore le résumé", () => {
    const text = '{"a":1}\nscripts 76 (10 with findings)\n{"a":2}\n{"a":';
    expect(parseJsonLines<{ a: number }>(text)).toEqual([{ a: 1 }, { a: 2 }]);
  });
});

describe("scriptCount", () => {
  it("lit le nombre de scripts du résumé de pex", () => {
    expect(scriptCount("scripts 15199 (1667 with findings)  functions 60617")).toBe(15199);
    expect(scriptCount("nothing")).toBeUndefined();
  });
});

describe("archives", () => {
  it("reconnaît l'archive d'un résultat", () => {
    expect(archiveOf(`${DATA}/Skyrim - Misc.bsa:scripts\\form.pex`)).toBe("Skyrim - Misc.bsa");
    expect(archiveOf(`${DATA}/Scripts/form.pex`)).toBeUndefined();
  });
  it("sépare les archives de Bethesda de celles des mods", () => {
    for (const name of [
      "Skyrim - Misc.bsa",
      "Update.bsa",
      "Dawnguard.bsa",
      "ccbgssse067-daedinv.bsa",
      "_ResourcePack.bsa",
    ]) {
      expect(isVanillaArchive(name)).toBe(true);
    }
    expect(isVanillaArchive("BlindCliffFixes.bsa")).toBe(false);
    expect(isVanillaArchive("unofficial skyrim special edition patch.bsa")).toBe(false);
  });
});

describe("modFindings", () => {
  it("écarte les remarques, les archives de Bethesda et les défauts déjà présents chez Bethesda", () => {
    const vanilla = finding(`${DATA}/Skyrim - Misc.bsa:scripts\\objectreference.pex`);
    const sameInMod = finding(`${DATA}/Scripts/objectreference.pex`);
    const modOwn = finding(`${DATA}/MyMod.bsa:scripts\\mymod.pex`, {
      object: "mymod",
      function: "OnInit",
      rule: "loop-no-exit",
      severity: "error",
    });
    const info = finding(`${DATA}/Scripts/actor.pex`, {
      object: "actor",
      severity: "info",
      rule: "property-unused",
    });
    expect(modFindings([vanilla, sameInMod, modOwn, info])).toEqual([modOwn]);
  });
});

describe("functionRange", () => {
  const src = [
    "Scriptname Test extends ObjectReference",
    "",
    "Auto State waiting",
    "    Event OnTriggerEnter(ObjectReference akActor)",
    "        While True",
    "        EndWhile",
    "    EndEvent",
    "EndState",
    "",
    "Int Function Count(Int a) global",
    "    Return a",
    "EndFunction",
    "Function Native() native",
  ].join("\n");
  it("trouve un événement dans un état", () => {
    expect(functionRange(src, "OnTriggerEnter")).toEqual({ from: 4, to: 7 });
  });
  it("trouve une fonction typée, sans tenir compte de la casse", () => {
    expect(functionRange(src, "count")).toEqual({ from: 10, to: 12 });
  });
  it("donne une seule ligne pour une fonction native", () => {
    expect(functionRange(src, "Native")).toEqual({ from: 13, to: 13 });
  });
  it("ne trouve rien sans nom", () => {
    expect(functionRange(src, "")).toBeUndefined();
    expect(functionRange(src, "Missing")).toBeUndefined();
  });
});

describe("lineDiff", () => {
  it("marque les lignes sans équivalent de chaque côté", () => {
    const r = lineDiff(
      ["Float Days = 10.0", "If HasQuestItems()", "    Return", "EndIf", "Disable()"],
      31,
      ["Float Days = 2.0", "Disable()"],
      31,
    );
    expect(r.old.map((l) => l.changed)).toEqual([true, true, true, true, false]);
    expect(r.new.map((l) => [l.n, l.changed])).toEqual([
      [31, true],
      [32, false],
    ]);
  });
});
