import { describe, expect, it } from "vitest";

import { diffProfiles } from "./profileDiff";

describe("diffProfiles", () => {
  it("sépare ce qui n'est actif que d'un côté", () => {
    const r = diffProfiles(
      { x: { enabled: true }, y: { enabled: true } },
      { y: { enabled: true }, z: { enabled: true }, x: { enabled: false } },
      new Set(["x", "y", "z", "w"]),
    );
    expect(r).toEqual({ onlyA: ["x"], onlyB: ["z"], both: 1 });
  });
});
