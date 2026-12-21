import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { STEPS } from "./steps";

const locale = (lang: string): Record<string, string> =>
  JSON.parse(
    readFileSync(path.resolve(__dirname, `../../../../../locales/${lang}/common.json`), "utf8"),
  );

describe("future step", () => {
  const welcome = STEPS.find((step) => step.id === "future");

  it("comes right after the welcome, so it shows at the first launch", () => {
    expect(STEPS.findIndex((step) => step.id === "future")).toBe(
      STEPS.findIndex((step) => step.id === "welcome") + 1,
    );
  });

  it("says mORTEX will open to other games, and that Skyrim comes first for now", () => {
    expect(welcome?.text).toContain("open to other games in the future");
    expect(welcome?.text).toContain("reserved for Skyrim");
  });

  it.each([
    ["fr", "d'autres jeux", "réservé à Skyrim"],
    ["es", "otros juegos", "reserva a Skyrim"],
    ["it", "altri giochi", "riservato a Skyrim"],
  ])("is translated in %s with the same message", (lang, others, skyrim) => {
    const text = locale(lang)[welcome?.text ?? ""];
    expect(text).toContain(others);
    expect(text).toContain(skyrim);
  });
});
