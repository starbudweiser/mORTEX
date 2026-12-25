import { describe, expect, it } from "vitest";

import { lastLines } from "./freeze";

describe("lastLines", () => {
  it("garde les dernières lignes non vides", () => {
    expect(lastLines("a\r\n\r\nb  \nc\n", 2)).toEqual(["b", "c"]);
  });
});
