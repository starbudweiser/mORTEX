import { describe, expect, it } from "vitest";

import { retoursConfig } from "./config";

describe("retoursConfig", () => {
  it("names the developer by the pseudonym, not by the first name", () => {
    expect(retoursConfig.devName).toBe("Starbudweiser");
  });
});
