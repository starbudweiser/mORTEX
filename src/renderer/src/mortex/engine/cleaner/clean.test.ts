import { describe, expect, it } from "vitest";

import { cleanPlugin } from "./clean";
import {
  FLAG_DELETED,
  FLAG_DISABLED,
  FLAG_PERSISTENT,
  type INode,
  type IRecord,
  parsePlugin,
  readSubrecords,
  recordData,
  writeSubrecords,
} from "./esp";

// ---- fabrication de petits plugins en mémoire ----

const sub = (type: string, data: Buffer | number[] | string) => ({
  type,
  data: Buffer.isBuffer(data)
    ? data
    : typeof data === "string"
      ? Buffer.from(`${data}\0`, "latin1")
      : Buffer.from(data),
});

function record(
  type: string,
  formId: number,
  subs: Array<ReturnType<typeof sub>>,
  flags = 0,
): Buffer {
  const data = writeSubrecords(subs);
  const head = Buffer.alloc(24);
  head.write(type, 0, 4, "latin1");
  head.writeUInt32LE(data.length, 4);
  head.writeUInt32LE(flags >>> 0, 8);
  head.writeUInt32LE(formId >>> 0, 12);
  head.writeUInt16LE(44, 20);
  return Buffer.concat([head, data]);
}

function group(label: Buffer | string, groupType: number, children: Buffer[]): Buffer {
  const body = Buffer.concat(children);
  const head = Buffer.alloc(24);
  head.write("GRUP", 0, 4, "latin1");
  head.writeUInt32LE(24 + body.length, 4);
  if (typeof label === "string") head.write(label, 8, 4, "latin1");
  else label.copy(head, 8);
  head.writeInt32LE(groupType, 12);
  return Buffer.concat([head, body]);
}

const fidLabel = (fid: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(fid, 0);
  return b;
};

function plugin(masters: string[], nodes: Buffer[], headerFlags = 0x1): Buffer {
  const hedr = Buffer.alloc(12);
  hedr.writeFloatLE(1.71, 0);
  hedr.writeInt32LE(0, 4); // recompté par le nettoyeur
  hedr.writeUInt32LE(0x800, 8);
  const subs = [sub("HEDR", hedr)];
  for (const m of masters) subs.push(sub("MAST", m), sub("DATA", Buffer.alloc(8)));
  return Buffer.concat([record("TES4", 0, subs, headerFlags), ...nodes]);
}

const position = (x: number, y: number, z: number) => {
  const b = Buffer.alloc(24);
  b.writeFloatLE(x, 0);
  b.writeFloatLE(y, 4);
  b.writeFloatLE(z, 8);
  return b;
};

/** Une condition CTDA de 32 octets, avec du remplissage au choix. */
const ctda = (junk: number) => {
  const b = Buffer.alloc(32);
  b.writeUInt8(0, 0);
  b.writeUInt8(junk, 1);
  b.writeFloatLE(1, 4);
  b.writeUInt16LE(72, 8);
  b.writeUInt8(junk, 10);
  return b;
};

const all = (nodes: INode[]): IRecord[] =>
  nodes.flatMap((n) => (n.kind === "group" ? all(n.children) : [n]));

const BASE = "Skyrim.esm";
// maître de base : un sort, un paquet de conditions, une cellule avec une référence
const SPELL = 0x00001000;
const PACKAGE = 0x00001001;
const CELL = 0x00002000;
const REF = 0x00002001;
const REF2 = 0x00002002;

function baseMaster(): Buffer {
  return plugin(
    [],
    [
      group("SPEL", 0, [
        record("SPEL", SPELL, [sub("EDID", "Fireball"), sub("DATA", [1, 2, 3, 4])]),
      ]),
      group("PACK", 0, [record("PACK", PACKAGE, [sub("EDID", "Wander"), sub("CTDA", ctda(0x11))])]),
      group("CELL", 0, [
        group(Buffer.alloc(4), 2, [
          group(Buffer.alloc(4), 3, [
            record("CELL", CELL, [sub("EDID", "Room"), sub("DATA", [1, 0])]),
            group(fidLabel(CELL), 6, [
              group(fidLabel(CELL), 9, [
                record("REFR", REF, [sub("NAME", [0x10, 0, 0, 0]), sub("DATA", position(1, 2, 3))]),
                record(
                  "REFR",
                  REF2,
                  [sub("NAME", [0x11, 0, 0, 0]), sub("DATA", position(4, 5, 6))],
                  FLAG_PERSISTENT,
                ),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
  );
}

const masters = (extra: Record<string, Buffer> = {}) =>
  new Map<string, Buffer>([["skyrim.esm", baseMaster()], ...Object.entries(extra)]);

function cellWith(children: Buffer[]): Buffer {
  return group("CELL", 0, [
    group(Buffer.alloc(4), 2, [
      group(Buffer.alloc(4), 3, [
        record("CELL", CELL, [sub("EDID", "Room"), sub("DATA", [1, 0])]),
        group(fidLabel(CELL), 6, [group(fidLabel(CELL), 9, children)]),
      ]),
    ]),
  ]);
}

describe("cleanPlugin : ITM", () => {
  it("retire un enregistrement identique au maître et recompte l'en-tête", () => {
    const mod = plugin(
      [BASE],
      [
        group("SPEL", 0, [
          record("SPEL", SPELL, [sub("EDID", "Fireball"), sub("DATA", [1, 2, 3, 4])]),
          record("SPEL", 0x01000800, [sub("EDID", "NewSpell")]),
        ]),
      ],
    );
    const report = cleanPlugin(mod, masters(), BASE);
    expect(report.itm).toBe(1);
    const out = parsePlugin(report.output!);
    expect(all(out.nodes).map((r) => r.formId)).toEqual([0x01000800]);
    const hedr = readSubrecords(recordData(out.header)).find((s) => s.type === "HEDR")!;
    expect(hedr.data.readInt32LE(4)).toBe(2); // un groupe + un enregistrement
  });

  it("garde un enregistrement modifié et ne produit rien s'il n'y a rien à faire", () => {
    const mod = plugin(
      [BASE],
      [
        group("SPEL", 0, [
          record("SPEL", SPELL, [sub("EDID", "Fireball"), sub("DATA", [9, 2, 3, 4])]),
        ]),
      ],
    );
    const report = cleanPlugin(mod, masters(), BASE);
    expect(report.itm).toBe(0);
    expect(report.output).toBeUndefined();
  });

  it("ignore le remplissage des conditions, comme xEdit", () => {
    const mod = plugin(
      [BASE],
      [
        group("PACK", 0, [
          record("PACK", PACKAGE, [sub("EDID", "Wander"), sub("CTDA", ctda(0x7f))]),
        ]),
      ],
    );
    expect(cleanPlugin(mod, masters(), BASE).itm).toBe(1);
  });

  it("garde un enregistrement qui rétablit l'original après un maître intermédiaire", () => {
    const update = plugin(
      [BASE],
      [
        group("SPEL", 0, [
          record("SPEL", SPELL, [sub("EDID", "Fireball"), sub("DATA", [5, 5, 5, 5])]),
        ]),
      ],
    );
    const mod = plugin(
      [BASE, "Update.esm"],
      [
        group("SPEL", 0, [
          record("SPEL", SPELL, [sub("EDID", "Fireball"), sub("DATA", [1, 2, 3, 4])]),
        ]),
      ],
    );
    const report = cleanPlugin(mod, masters({ "update.esm": update }), BASE);
    expect(report.itm).toBe(0);
  });

  it("traduit la numérotation quand un maître ne numérote pas ses maîtres comme le plugin", () => {
    const other = plugin(["Other.esm"], []);
    const mod = plugin(
      ["Other.esm", BASE],
      [
        group("SPEL", 0, [
          record("SPEL", 0x01001000, [sub("EDID", "Fireball"), sub("DATA", [1, 2, 3, 4])]),
        ]),
      ],
    );
    const report = cleanPlugin(
      mod,
      new Map([
        ["other.esm", other],
        ["skyrim.esm", baseMaster()],
      ]),
      BASE,
    );
    expect(report.itm).toBe(1);
    expect(report.unverifiable).toBe(0);
  });

  // HearthFires.esm n'a pas Dawnguard.esm pour maître : son propre numéro est 01, pas 02
  const hearthfires = () =>
    plugin(
      [BASE],
      [
        group("SPEL", 0, [
          record("SPEL", 0x01003000, [
            sub("EDID", "HfSpell"),
            sub("DATA", [0x00, 0x20, 0x00, 0x01]),
          ]),
          record("SPEL", 0x01002000, [sub("EDID", "Target")]),
        ]),
      ],
    );
  const dawnguard = () => plugin([BASE], []);

  it("reconnaît un FormID renuméroté entre deux maîtres", () => {
    // le plugin désigne la même cible 0x01002000 de HearthFires sous le numéro 0x02002000
    const mod = plugin(
      [BASE, "Dawnguard.esm", "HearthFires.esm"],
      [
        group("SPEL", 0, [
          record("SPEL", 0x02003000, [
            sub("EDID", "HfSpell"),
            sub("DATA", [0x00, 0x20, 0x00, 0x02]),
          ]),
        ]),
      ],
    );
    const report = cleanPlugin(
      mod,
      masters({ "dawnguard.esm": dawnguard(), "hearthfires.esm": hearthfires() }),
      BASE,
    );
    expect(report.itm).toBe(1);
    expect(report.unverifiable).toBe(0);
  });

  it("ne déclare pas identiques deux octets égaux qui désignent des enregistrements différents", () => {
    // 0x01002000 : Dawnguard pour le plugin, HearthFires pour le maître
    const mod = plugin(
      [BASE, "Dawnguard.esm", "HearthFires.esm"],
      [
        group("SPEL", 0, [
          record("SPEL", 0x02003000, [
            sub("EDID", "HfSpell"),
            sub("DATA", [0x00, 0x20, 0x00, 0x01]),
          ]),
        ]),
      ],
    );
    const dg = plugin([BASE], [group("SPEL", 0, [record("SPEL", 0x01002000, [sub("EDID", "D")])])]);
    const report = cleanPlugin(
      mod,
      masters({ "dawnguard.esm": dg, "hearthfires.esm": hearthfires() }),
      BASE,
    );
    expect(report.itm).toBe(0);
    expect(report.unverifiable).toBe(1);
  });

  it("compare les textes localisés par leur texte, pas par leur numéro", () => {
    const LOCALIZED = 0x1 | 0x80;
    const name = (id: number) => sub("FULL", [id, 0, 0, 0]);
    const master = plugin(
      [],
      [group("SPEL", 0, [record("SPEL", SPELL, [sub("EDID", "Fireball"), name(7)])])],
      LOCALIZED,
    );
    const mod = plugin(
      [BASE],
      [group("SPEL", 0, [record("SPEL", SPELL, [sub("EDID", "Fireball"), name(3)])])],
      LOCALIZED,
    );
    const run = (pluginText: string) =>
      cleanPlugin(mod, new Map([["skyrim.esm", master]]), BASE, {
        plugin: (id) => (id === 3 ? pluginText : undefined),
        masters: new Map([["skyrim.esm", (id: number) => (id === 7 ? "Boule de feu" : undefined)]]),
      });
    expect(run("Boule de feu").itm).toBe(1);
    expect(run("Boule de glace").itm).toBe(0);
    // sans les tables, on ne peut pas savoir : rien n'est retiré
    expect(cleanPlugin(mod, new Map([["skyrim.esm", master]]), BASE).itm).toBe(0);
  });

  it("garde une cellule identique qui porte une référence modifiée", () => {
    const mod = plugin(
      [BASE],
      [
        cellWith([
          record("REFR", REF, [sub("NAME", [0x10, 0, 0, 0]), sub("DATA", position(9, 9, 9))]),
        ]),
      ],
    );
    const report = cleanPlugin(mod, masters(), BASE);
    expect(report.itm).toBe(0);
    expect(report.keptParents).toBe(1);
  });

  it("ignore un emplacement (XLRL) que le plugin ajoute à une référence", () => {
    const ref = (extra: Array<ReturnType<typeof sub>>) =>
      record("REFR", REF, [sub("NAME", [0x10, 0, 0, 0]), ...extra, sub("DATA", position(1, 2, 3))]);
    const added = cleanPlugin(
      plugin([BASE], [cellWith([ref([sub("XLRL", [0x30, 0, 0, 0])])])]),
      masters(),
      BASE,
    );
    expect(added.itm).toBe(2);
  });

  it("retire une cellule identique dont le groupe d'enfants est vide, comme xEdit", () => {
    const mod = plugin([BASE], [cellWith([])]);
    const report = cleanPlugin(mod, masters(), BASE);
    expect(report.itm).toBe(1);
    expect(parsePlugin(report.output!).nodes).toHaveLength(0);
  });

  it("retire la cellule et ses groupes quand ses enfants sont tous identiques", () => {
    const mod = plugin(
      [BASE],
      [
        cellWith([
          record("REFR", REF, [sub("NAME", [0x10, 0, 0, 0]), sub("DATA", position(1, 2, 3))]),
        ]),
      ],
    );
    const report = cleanPlugin(mod, masters(), BASE);
    expect(report.itm).toBe(2);
    expect(parsePlugin(report.output!).nodes).toHaveLength(0);
  });
});

describe("cleanPlugin : références supprimées", () => {
  it("rétablit une référence supprimée, désactivée, sous le sol, avec le joueur comme parent", () => {
    const mod = plugin([BASE], [cellWith([record("REFR", REF, [], FLAG_DELETED)])]);
    const report = cleanPlugin(mod, masters(), BASE);
    expect(report.udr).toBe(1);
    const ref = all(parsePlugin(report.output!).nodes).find((r) => r.formId === REF)!;
    expect(ref.flags & FLAG_DELETED).toBe(0);
    expect(ref.flags & FLAG_DISABLED).toBe(FLAG_DISABLED);
    const subs = readSubrecords(recordData(ref));
    expect(subs.map((s) => s.type)).toEqual(["NAME", "XESP", "DATA"]);
    expect(subs[2].data.readFloatLE(8)).toBe(-30000);
    expect(subs[1].data.readUInt32LE(0)).toBe(0x14);
    expect(subs[1].data.readUInt8(4)).toBe(1);
  });

  it("ne déplace pas une référence persistante", () => {
    const mod = plugin(
      [BASE],
      [cellWith([record("REFR", REF2, [], FLAG_DELETED | FLAG_PERSISTENT)])],
    );
    const report = cleanPlugin(mod, masters(), BASE);
    const ref = all(parsePlugin(report.output!).nodes).find((r) => r.formId === REF2)!;
    const data = readSubrecords(recordData(ref)).find((s) => s.type === "DATA")!;
    expect(data.data.readFloatLE(8)).toBe(6);
  });

  it("signale un navmesh supprimé sans le toucher", () => {
    const mod = plugin([BASE], [cellWith([record("NAVM", 0x00002003, [], FLAG_DELETED)])]);
    const report = cleanPlugin(mod, masters(), BASE);
    expect(report.navmeshDeleted).toBe(1);
    expect(report.output).toBeUndefined();
  });
});
