/**
 * Essai du nettoyeur sur de vrais maîtres, comparé aux comptes que LOOT tient de SSEEdit :
 * mêmes références rétablies (UDR), jamais plus d'ITM retirés que SSEEdit (le nettoyeur ne
 * retire que ce qu'il sait prouver identique), et un fichier de sortie cohérent.
 * Ignoré sans MORTEX_CLEAN_DIR (un dossier contenant des copies de Skyrim.esm, Update.esm,
 * Dawnguard.esm, HearthFires.esm et Dragonborn.esm) ; MORTEX_CLEAN_EXPECT donne les comptes
 * attendus au format « Update.esm=476/93,Dawnguard.esm=853/82 ».
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { cleanPlugin } from "./clean";
import { type INode, masterNames, parsePlugin, readSubrecords, recordData } from "./esp";

const dir = process.env.MORTEX_CLEAN_DIR;
const expected = Object.fromEntries(
  (process.env.MORTEX_CLEAN_EXPECT ?? "")
    .split(",")
    .filter(Boolean)
    .map((pair) => {
      const [name, counts] = pair.split("=");
      const [itm, udr] = counts.split("/").map(Number);
      return [name, { itm, udr }];
    }),
);

describe.skipIf(dir === undefined)("cleanPlugin sur les maîtres du jeu", () => {
  const cache = new Map<string, Buffer>();
  const load = (name: string) => {
    const key = name.toLowerCase();
    if (!cache.has(key)) cache.set(key, readFileSync(path.join(dir!, name)));
    return cache.get(key)!;
  };

  for (const name of Object.keys(expected)) {
    it(`${name} : mêmes comptes que SSEEdit`, () => {
      const buf = load(name);
      const parsed = parsePlugin(buf);
      const own = masterNames(parsed.header);
      // même convention que Bethesda : HEDR compte enregistrements et groupes, sans TES4
      const countAll = (list: INode[]): number =>
        list.reduce((sum, n) => sum + 1 + (n.kind === "group" ? countAll(n.children) : 0), 0);
      const hedr0 = readSubrecords(recordData(parsed.header)).find((s) => s.type === "HEDR")!;
      expect(hedr0.data.readInt32LE(4)).toBe(countAll(parsed.nodes));
      const masters = new Map(own.map((m) => [m.toLowerCase(), load(m)] as const));
      const started = Date.now();
      const report = cleanPlugin(buf, masters, "Skyrim.esm");
      // eslint-disable-next-line no-console
      console.log(name, { ...report, output: report.output?.length }, `${Date.now() - started} ms`);
      if (report.output !== undefined) {
        writeFileSync(path.join(dir!, `${name}.cleaned`), report.output);
        // le résultat se relit et ne contient plus aucun ITM
        const again = cleanPlugin(report.output, masters, "Skyrim.esm");
        expect(again.itm).toBe(0);
        expect(again.udr).toBe(0);
      }
      writeFileSync(
        path.join(dir!, `${name}.json`),
        JSON.stringify({ ...report, output: undefined }),
      );
      expect(report.udr).toBe(expected[name].udr);
      expect(report.itm).toBeLessThanOrEqual(expected[name].itm);
      if (report.output !== undefined) {
        // l'en-tête annonce le bon nombre d'enregistrements et de groupes
        const out = parsePlugin(report.output);
        const count = (list: INode[]): number =>
          list.reduce((sum, n) => sum + 1 + (n.kind === "group" ? count(n.children) : 0), 0);
        const hedr = readSubrecords(recordData(out.header)).find((s) => s.type === "HEDR")!;
        expect(hedr.data.readInt32LE(4)).toBe(count(out.nodes));
      }
    }, 300_000);
  }
});
