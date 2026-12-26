import { describe, expect, expectTypeOf, it } from "vitest";

import { MortexError } from "../errors/base";
import type { MortexModId } from "./ids";
import { MortexModStagingFolder, MortexStagingFolder } from "./stagingFolders";

describe("staging folder brands", () => {
  it("keep the folder they are given", () => {
    expect(MortexStagingFolder("D:\\Vortex Mods\\skyrimse")).toBe("D:\\Vortex Mods\\skyrimse");
    expect(MortexModStagingFolder("mod-1-folder")).toBe("mod-1-folder");
  });

  it("reject an empty string", () => {
    expect(() => MortexStagingFolder("")).toThrow(MortexError);
    expect(() => MortexModStagingFolder("")).toThrow(MortexError);
  });

  it("are not made from a plain string, from each other or from a mod id", () => {
    expectTypeOf<string>().not.toExtend<MortexStagingFolder>();
    expectTypeOf<string>().not.toExtend<MortexModStagingFolder>();
    expectTypeOf<MortexModStagingFolder>().not.toExtend<MortexStagingFolder>();
    expectTypeOf<MortexStagingFolder>().not.toExtend<MortexModStagingFolder>();
    expectTypeOf<MortexModId>().not.toExtend<MortexModStagingFolder>();
    expectTypeOf<MortexModStagingFolder>().not.toExtend<MortexModId>();
    expectTypeOf<MortexModStagingFolder>().toExtend<string>();
  });
});
