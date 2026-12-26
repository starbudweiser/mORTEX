import { describe, expect, expectTypeOf, it } from "vitest";

import { MortexError } from "../errors/base";
import { MortexModId, MortexProfileId } from "./ids";

describe("id brands", () => {
  it("keep the id they are given", () => {
    expect(MortexModId("mod-1")).toBe("mod-1");
    expect(MortexProfileId("profile-1")).toBe("profile-1");
  });

  it("reject an empty string", () => {
    expect(() => MortexModId("")).toThrow(MortexError);
    expect(() => MortexProfileId("")).toThrow(MortexError);
  });

  it("reject a value that is not a string", () => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    expect(() => MortexModId(undefined as unknown as string)).toThrow(MortexError);
  });

  it("are not made from a plain string or from another kind of id", () => {
    expectTypeOf<string>().not.toExtend<MortexModId>();
    expectTypeOf<MortexProfileId>().not.toExtend<MortexModId>();
    expectTypeOf<MortexModId>().not.toExtend<MortexProfileId>();
    expectTypeOf<MortexModId>().toExtend<string>();
  });
});
