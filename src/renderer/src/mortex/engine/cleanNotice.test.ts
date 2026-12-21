import { readFileSync } from "node:fs";
import path from "node:path";

import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";

import { cleanedNotice, nothingToCleanNotice, TOAST_MAX_MS } from "./cleanNotice";
import { canClean, CLEANER_UNSUPPORTED } from "./useCleaner";

const KEY =
  "{{name}} cleaned: {{itm}} identical records removed, {{udr}} references restored. ⌘Z puts the original back.";

const locale = (lang: string): Record<string, string> =>
  JSON.parse(
    readFileSync(path.resolve(__dirname, `../../../../../locales/${lang}/common.json`), "utf8"),
  );

/** Un `t` qui lit le vrai fichier de langue et remplace les {{variables}}. */
const tFor = (lang: string) =>
  ((key: string, vars: Record<string, string | number>) =>
    (locale(lang)[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k]))) as TFunction;

describe("canClean", () => {
  it("only handles Skyrim SE and VR", () => {
    expect(canClean("skyrimse")).toBe(true);
    expect(canClean("skyrimvr")).toBe(true);
    for (const game of [
      "skyrim",
      "enderal",
      "enderalspecialedition",
      "fallout3",
      "falloutnv",
      "fallout4",
      "fallout4vr",
    ])
      expect(canClean(game)).toBe(false);
  });

  it("has its refusal message in every language", () => {
    for (const lang of ["en", "fr", "es", "it"])
      expect(locale(lang)[CLEANER_UNSUPPORTED]).toBeTruthy();
    expect(locale("fr")[CLEANER_UNSUPPORTED]).toBe("Le nettoyeur ne gère que Skyrim SE");
  });
});

describe("cleanedNotice", () => {
  it("is a success the toast system shows (5 s or less)", () => {
    const notice = cleanedNotice(tFor("en"), "Unofficial Patch.esp", { itm: 12, udr: 3 });
    expect(notice.type).toBe("success");
    expect(notice.displayMS).toBeLessThanOrEqual(TOAST_MAX_MS);
  });

  it.each([
    ["en", "Unofficial Patch.esp cleaned: 12", "⌘Z puts the original back"],
    ["fr", "Unofficial Patch.esp nettoyé : 12", "⌘Z remet l'original"],
    ["es", "Unofficial Patch.esp limpio: 12", "⌘Z recupera el original"],
    ["it", "Unofficial Patch.esp pulito: 12", "⌘Z ripristina l'originale"],
  ])("names the plugin, the records and ⌘Z in %s", (lang, start, undo) => {
    const { message } = cleanedNotice(tFor(lang), "Unofficial Patch.esp", { itm: 12, udr: 3 });
    expect(message).toContain(start);
    expect(message).toContain("3");
    expect(message).toContain(undo);
    expect(message).not.toContain("{{");
  });

  it("has the key in every language", () => {
    for (const lang of ["en", "fr", "es", "it"]) expect(locale(lang)[KEY]).toBeTruthy();
  });
});

describe("nothingToCleanNotice", () => {
  const t = tFor("en");

  it.each([
    ["plain", { keptParents: 0, unverifiable: 0 }, 0],
    ["flagged by LOOT", { keptParents: 4, unverifiable: 2 }, 7],
  ])("stays a toast (5 s or less) when %s", (_, report, lootItm) => {
    const notice = nothingToCleanNotice(t, "Dawnguard.esm", report, lootItm);
    expect(notice.displayMS).toBeLessThanOrEqual(TOAST_MAX_MS);
    expect(notice.message).toContain("Dawnguard.esm");
  });

  it("explains LOOT's count and what stays", () => {
    const { message } = nothingToCleanNotice(
      t,
      "Dawnguard.esm",
      { keptParents: 4, unverifiable: 2 },
      7,
    );
    expect(message).toContain("LOOT counts 7");
    expect(message).toContain("4 identical record");
    expect(message).toContain("2 record");
  });
});
