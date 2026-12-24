import { beforeEach, describe, expect, it, vi } from "vitest";

import type { IInstruction } from "@/extensions/mod_management/types/IInstallResult";

import {
  applyFomodSkseChoice,
  archiveFolder,
  inspectFomodDlls,
  otherInstalledFiles,
} from "./fomodSkse";
import type * as SkseModule from "./skse";
import { type IPeInfo, type ISkseRuntime, packVersion } from "./skse";

const fakePe = new Map<string, IPeInfo>();

vi.mock("./skse", async (importOriginal) => {
  const real = await importOriginal<typeof SkseModule>();
  return {
    ...real,
    readPe: async (file: string) => fakePe.get(file.replace(/\\/g, "/").replace(/^\/tmp\//, "")),
  };
});

const pe = (compatible: number[][]): IPeInfo => ({
  is64: true,
  timeDateStamp: 1_700_000_000,
  exports: new Set(["SKSEPlugin_Version", "SKSEPlugin_Load"]),
  versionData: {
    dataVersion: 1,
    pluginVersion: 0x03010000,
    name: "Precision Dodge",
    author: "Ralof",
    versionIndependenceEx: 0,
    versionIndependence: 0,
    compatibleVersions: compatible.map(packVersion),
    seVersionRequired: 0,
  },
});

const runtime: ISkseRuntime = {
  gameVersion: [1, 6, 1170, 0],
  runtime: packVersion([1, 6, 1170, 0]),
  skse: [2, 2, 6, 0],
  addressLibrary: true,
};

const copy = (source: string, destination: string): IInstruction => ({
  type: "copy",
  source,
  destination,
});

const OLD = "AE 1.6.640/SKSE/Plugins/PrecisionDodge.dll";
const NEW = "AE 1.6.1170/SKSE/Plugins/PrecisionDodge.dll";
const DEST = "SKSE/Plugins/PrecisionDodge.dll";

beforeEach(() => {
  fakePe.clear();
  fakePe.set(OLD, pe([[1, 6, 640, 0]]));
  fakePe.set(NEW, pe([[1, 6, 1170, 0]]));
});

describe("inspectFomodDlls", () => {
  it("signale la DLL choisie et propose celle faite pour le jeu", async () => {
    const issues = await inspectFomodDlls(
      "/tmp",
      [copy(OLD, DEST), copy("PrecisionDodge.esp", "PrecisionDodge.esp")],
      [OLD, NEW, "PrecisionDodge.esp"],
      runtime,
    );
    expect(issues).toHaveLength(1);
    expect(issues[0].source).toBe(OLD);
    expect(issues[0].plugin.reason).toBe("versionList");
    expect(issues[0].alternative?.source).toBe(NEW);
  });

  it("ne dit rien quand la DLL choisie est la bonne", async () => {
    const issues = await inspectFomodDlls("/tmp", [copy(NEW, DEST)], [OLD, NEW], runtime);
    expect(issues).toEqual([]);
  });

  it("signale sans alternative quand l'archive n'a rien pour ce jeu", async () => {
    const issues = await inspectFomodDlls("/tmp", [copy(OLD, DEST)], [OLD], runtime);
    expect(issues).toHaveLength(1);
    expect(issues[0].alternative).toBeUndefined();
  });

  it("ignore les DLL posées ailleurs que dans SKSE/Plugins", async () => {
    const issues = await inspectFomodDlls(
      "/tmp",
      [copy(OLD, "Tools/Precision.dll")],
      [OLD],
      runtime,
    );
    expect(issues).toEqual([]);
  });

  it("ne juge rien si la version du jeu est inconnue", async () => {
    const issues = await inspectFomodDlls("/tmp", [copy(OLD, DEST)], [OLD], {
      runtime: 0,
      addressLibrary: false,
    });
    expect(issues).toEqual([]);
  });
});

describe("applyFomodSkseChoice", () => {
  const instructions = [copy(OLD, DEST), copy("PrecisionDodge.esp", "PrecisionDodge.esp")];
  const issues = [
    {
      source: OLD,
      destination: DEST,
      plugin: { file: "PrecisionDodge.dll", loads: false },
      alternative: { source: NEW, plugin: { file: "PrecisionDodge.dll", loads: true } },
    },
  ];

  it("remplace la DLL par sa version pour le jeu, même destination", () => {
    const out = applyFomodSkseChoice(instructions, issues, "swap");
    expect(out[0]).toEqual(copy(NEW, DEST));
    expect(out[1]).toEqual(instructions[1]);
  });

  it("retire la DLL et garde le reste", () => {
    expect(applyFomodSkseChoice(instructions, issues, "skipDll")).toEqual([instructions[1]]);
  });

  it("laisse tout tel quel pour « Installer quand même »", () => {
    expect(applyFomodSkseChoice(instructions, issues, "keep")).toBe(instructions);
  });

  it("liste le reste du mod", () => {
    expect(otherInstalledFiles(instructions, issues)).toEqual(["PrecisionDodge.esp"]);
  });
});

describe("archiveFolder", () => {
  it("retire SKSE/Plugins et garde le dossier de l'option", () => {
    expect(archiveFolder(OLD)).toBe("AE 1.6.640");
    expect(archiveFolder("SKSE\\Plugins\\X.dll")).toBe("");
    expect(archiveFolder("Options/SE/X.dll")).toBe("Options/SE");
  });
});
