import { describe, expect, it } from "vitest";

import { lz4Frame } from "../../../extensions/ini_editor/bsaRead";
import { isLString, lstringText, parseStrings } from "./strings";

/** Une table de textes : (numéro, texte), avec ou sans longueur devant chaque texte. */
function table(entries: Array<[number, string]>, withLength: boolean): Buffer {
  const dir = Buffer.alloc(entries.length * 8);
  const parts: Buffer[] = [];
  let offset = 0;
  entries.forEach(([id, text], i) => {
    dir.writeUInt32LE(id, i * 8);
    dir.writeUInt32LE(offset, i * 8 + 4);
    const body = Buffer.from(`${text}\0`, "latin1");
    const part = withLength ? Buffer.concat([Buffer.alloc(4), body]) : body;
    if (withLength) part.writeUInt32LE(body.length, 0);
    parts.push(part);
    offset += part.length;
  });
  const head = Buffer.alloc(8);
  head.writeUInt32LE(entries.length, 0);
  head.writeUInt32LE(offset, 4);
  return Buffer.concat([head, dir, ...parts]);
}

describe("tables de textes", () => {
  it("lit les deux formats (STRINGS et DL/ILSTRINGS)", () => {
    const entries: Array<[number, string]> = [
      [7, "Boule de feu"],
      [9, "Été"],
    ];
    for (const withLength of [false, true]) {
      const map = parseStrings(table(entries, withLength), withLength);
      expect(map.get(7)).toBe("Boule de feu");
      expect(map.get(9)).toBe(Buffer.from("Été", "latin1").toString("latin1"));
    }
  });

  it("lit un champ localisé ou en clair", () => {
    const id = Buffer.from([7, 0, 0, 0]);
    expect(lstringText({ localized: true, lookup: (n) => (n === 7 ? "Feu" : undefined) }, id)).toBe(
      "Feu",
    );
    expect(lstringText({ localized: true }, Buffer.alloc(4))).toBe("");
    expect(lstringText({ localized: false }, Buffer.from("Feu\0", "latin1"))).toBe("Feu");
    expect(isLString("BOOK", "CNAM")).toBe(true);
    expect(isLString("REFR", "CNAM")).toBe(false);
    expect(isLString("REFR", "FULL")).toBe(true);
  });

  it("décompresse une trame LZ4 avec une copie qui chevauche sa sortie", () => {
    // « abc » en littéraux, puis 9 octets recopiés depuis 3 octets plus tôt
    const block = Buffer.from([0x35, 0x61, 0x62, 0x63, 0x03, 0x00]);
    const size = Buffer.alloc(4);
    size.writeUInt32LE(block.length, 0);
    const frame = Buffer.concat([
      Buffer.from([0x04, 0x22, 0x4d, 0x18, 0x40, 0x40, 0x00]),
      size,
      block,
      Buffer.alloc(4),
    ]);
    expect(lz4Frame(frame, 12).toString("latin1")).toBe("abcabcabcabc");
  });
});
