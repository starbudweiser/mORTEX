import { describe, expect, it } from "vitest";

import { type IPeInfo, judge, packVersion, parsePe } from "./skse";

const AE = packVersion([1, 6, 1170, 0]);
const SE = packVersion([1, 5, 97, 0]);
const SKSE = packVersion([2, 2, 6, 0]);

const pe = (
  versionData?: Partial<NonNullable<IPeInfo["versionData"]>>,
  exports: string[] = [],
): IPeInfo => ({
  is64: true,
  timeDateStamp: 1_700_000_000,
  exports: new Set(versionData ? ["SKSEPlugin_Version", "SKSEPlugin_Load", ...exports] : exports),
  versionData: versionData
    ? {
        dataVersion: 1,
        pluginVersion: 0x01020000,
        name: "Test",
        author: "Me",
        versionIndependenceEx: 0,
        versionIndependence: 0,
        compatibleVersions: [],
        seVersionRequired: 0,
        ...versionData,
      }
    : undefined,
});

describe("judge (règles de SKSE 2.2.6)", () => {
  it("charge une DLL Address Library écrite pour 1.6.629+", () => {
    expect(judge("a.dll", pe({ versionIndependence: 0b101 }), AE, SKSE, true).loads).toBe(true);
  });
  it("refuse sans Address Library", () => {
    expect(judge("a.dll", pe({ versionIndependence: 0b101 }), AE, SKSE, false).reason).toBe(
      "addressLibraryMissing",
    );
  });
  it("refuse une DLL d'avant 1.6.629", () => {
    expect(judge("a.dll", pe({ versionIndependence: 0b001 }), AE, SKSE, true).reason).toBe(
      "pre629",
    );
  });
  it("accepte une DLL sans structures du jeu", () => {
    expect(
      judge("a.dll", pe({ versionIndependence: 0b001, versionIndependenceEx: 1 }), AE, SKSE, true)
        .loads,
    ).toBe(true);
  });
  it("suit la liste de versions", () => {
    const only640 = pe({ compatibleVersions: [packVersion([1, 6, 640, 0])] });
    const r = judge("a.dll", only640, AE, SKSE, true);
    expect(r.reason).toBe("versionList");
    expect(r.supports).toEqual(["1.6.640"]);
    expect(judge("a.dll", pe({ compatibleVersions: [AE] }), AE, SKSE, true).loads).toBe(true);
  });
  it("demande un SKSE plus récent", () => {
    const r = judge(
      "a.dll",
      pe({ versionIndependence: 0b101, seVersionRequired: packVersion([2, 2, 7, 0]) }),
      AE,
      SKSE,
      true,
    );
    expect(r.reason).toBe("newerSkse");
    expect(r.needs).toBe("2.2.7");
  });
  it("refuse une DLL sans données de version (ancienne 1.5.97)", () => {
    expect(
      judge("a.dll", pe(undefined, ["SKSEPlugin_Query", "SKSEPlugin_Load"]), AE, SKSE, true).reason,
    ).toBe("noVersionData");
  });
  it("ignore une DLL d'appoint qui n'est pas un plugin", () => {
    expect(
      judge("msdia140.dll", pe(undefined, ["DllGetClassObject"]), AE, SKSE, true),
    ).toMatchObject({ loads: true, helper: true });
  });
  it("refuse une DLL 32 bits", () => {
    expect(judge("a.dll", { ...pe({}), is64: false }, AE, SKSE, true).reason).toBe("legacy32");
  });
  it("sur 1.5.97, accepte SKSEPlugin_Query et refuse une DLL AE seulement", () => {
    expect(
      judge("a.dll", pe(undefined, ["SKSEPlugin_Query", "SKSEPlugin_Load"]), SE, SKSE, true).loads,
    ).toBe(true);
    expect(judge("a.dll", pe({ versionIndependence: 0b101 }), SE, SKSE, true).reason).toBe(
      "aeOnly",
    );
  });
  it("refuse une méthode de compatibilité inconnue", () => {
    expect(judge("a.dll", pe({ versionIndependence: 1 << 5 }), AE, SKSE, true).reason).toBe(
      "unknownMethod",
    );
  });
});

describe("parsePe", () => {
  it("rejette ce qui n'est pas un PE", () => {
    expect(parsePe(Buffer.from("pas une dll"))).toBeUndefined();
  });
});
