import { describe, expect, it } from "vitest";

import { ctdaKey, floatKey, memberOrder, recordIndex, subrecordKey, vmadKey } from "./schema";

/** Un VMAD : un script et ses propriétés (nom, type, valeur), dans l'ordre donné. */
function vmad(script: string, props: Array<[string, number, Buffer]>): Buffer {
  const str = (s: string) => {
    const b = Buffer.alloc(2 + s.length);
    b.writeUInt16LE(s.length, 0);
    b.write(s, 2, "latin1");
    return b;
  };
  const head = Buffer.alloc(6);
  head.writeInt16LE(5, 0);
  head.writeInt16LE(2, 2);
  head.writeUInt16LE(1, 4);
  const count = Buffer.alloc(2);
  count.writeUInt16LE(props.length, 0);
  const body = props.map(([name, type, value]) =>
    Buffer.concat([str(name), Buffer.from([type, 1]), value]),
  );
  return Buffer.concat([head, str(script), Buffer.from([0]), count, ...body]);
}
const int = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeInt32LE(n, 0);
  return b;
};
const float = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeFloatLE(n, 0);
  return b;
};

describe("comparaison à la xEdit", () => {
  it("arrondit les nombres à 6 décimales et les angles à 4 décimales en degrés", () => {
    const f = { d: 6, scale: 1 };
    expect(floatKey(1.07000005, f)).toBe(floatKey(1.06999993, f));
    expect(floatKey(1.07, f)).not.toBe(floatKey(1.071, f));
    expect(floatKey(-0, f)).toBe(floatKey(0, f));
    const angle = { d: 4, scale: 180 / Math.PI, angle: true };
    expect(floatKey(1.2000000476837158, angle)).toBe(floatKey(1.199999332427978, angle));
    // ramené dans [0, 2π[ : −91,673° = 268,327°
    expect(floatKey(-1.6, angle)).toBe(floatKey(-1.6 + 2 * Math.PI, angle));
  });

  it("compare les scripts sans l'ordre de leurs propriétés ni la casse des noms", () => {
    const a = vmad("MyScript", [
      ["Count", 3, int(2)],
      ["Speed", 4, float(1.5)],
    ]);
    const b = vmad("myscript", [
      ["speed", 4, float(1.5)],
      ["count", 3, int(2)],
    ]);
    expect(vmadKey(a)).toBe(vmadKey(b));
    const c = vmad("MyScript", [
      ["Count", 3, int(3)],
      ["Speed", 4, float(1.5)],
    ]);
    expect(vmadKey(a)).not.toBe(vmadKey(c));
  });

  it("lit la position d'une référence et ignore le remplissage de XNDP", () => {
    const refr = recordIndex("REFR")!;
    const xndp = refr.get("XNDP")!;
    const a = Buffer.from("bf3d0a0031020000", "hex");
    const b = Buffer.from("bf3d0a0031028a12", "hex");
    expect(subrecordKey(xndp, { type: "XNDP", data: a })).toBe(
      subrecordKey(xndp, { type: "XNDP", data: b }),
    );
    expect(refr.get("XLRL")?.p).toBe("benignIfAdded");
  });

  it("traduit les FormID d'une autre numérotation", () => {
    const xlcn = recordIndex("CELL")!.get("XLCN")!;
    const map = (fid: number) => (fid >>> 24 === 2 ? ((4 << 24) | (fid & 0xffffff)) >>> 0 : fid);
    const plugin = subrecordKey(xlcn, { type: "XLCN", data: Buffer.from("b9430104", "hex") });
    const master = subrecordKey(
      xlcn,
      { type: "XLCN", data: Buffer.from("b9430102", "hex") },
      undefined,
      map,
    );
    expect(master).toBe(plugin);
  });

  it("lit une condition selon sa fonction : octets inutilisés et nom de variable ignorés", () => {
    // type, 3 inutilisés, valeur, fonction, 2 inutilisés, param 1, param 2, run on, référence, param 3
    const ctda = (fn: number, p1: number, pad: number, runOn = 0, ref = 0) => {
      const b = Buffer.alloc(32);
      b[0] = 0;
      b.fill(pad, 1, 4);
      b.writeFloatLE(1, 4);
      b.writeUInt16LE(fn, 8);
      b.fill(pad, 10, 12);
      b.writeUInt32LE(p1, 12);
      b.writeUInt32LE(runOn, 20);
      b.writeUInt32LE(ref, 24);
      b.writeInt32LE(-1, 28);
      return b;
    };
    // GetGraphVariableInt : le paramètre 1 est un nom de variable, comparé par son texte (CIS1)
    expect(ctdaKey(ctda(675, 0x1234, 0))).toBe(ctdaKey(ctda(675, 0x9999, 0xff)));
    // GetIsID : le paramètre 1 est un FormID, comparé
    expect(ctdaKey(ctda(72, 0x1234, 0))).not.toBe(ctdaKey(ctda(72, 0x1235, 0)));
    // la référence ne compte que si la condition porte sur une référence (run on = 2)
    expect(ctdaKey(ctda(72, 1, 0, 0, 5))).toBe(ctdaKey(ctda(72, 1, 0, 0, 6)));
    expect(ctdaKey(ctda(72, 1, 0, 2, 5))).not.toBe(ctdaKey(ctda(72, 1, 0, 2, 6)));
  });

  it("compare les fragments de quête sans leur ordre", () => {
    const str = (t: string) => {
      const b = Buffer.alloc(2 + t.length);
      b.writeUInt16LE(t.length, 0);
      b.write(t, 2, "latin1");
      return b;
    };
    const frag = (stage: number, name: string) => {
      const b = Buffer.alloc(9);
      b.writeUInt16LE(stage, 0);
      b.writeInt32LE(0, 4);
      return Buffer.concat([b, str("QF_Script"), str(name)]);
    };
    const quest = (frags: Buffer[]) => {
      const head = Buffer.alloc(8);
      head.writeInt16LE(5, 0);
      head.writeInt16LE(2, 2);
      head.writeUInt16LE(0, 4); // aucun script
      head.writeInt8(2, 6); // version des fragments
      const count = Buffer.alloc(2);
      count.writeUInt16LE(frags.length, 0);
      return Buffer.concat([
        head.subarray(0, 7),
        count,
        str("QF_File"),
        ...frags,
        Buffer.from([0, 0]), // aucun alias
      ]);
    };
    const a = quest([frag(10, "Fragment_0"), frag(20, "Fragment_1")]);
    const b = quest([frag(20, "Fragment_1"), frag(10, "Fragment_0")]);
    const c = quest([frag(10, "Fragment_0"), frag(30, "Fragment_1")]);
    expect(vmadKey(a, undefined, "QUST")).toBe(vmadKey(b, undefined, "QUST"));
    expect(vmadKey(a, undefined, "QUST")).not.toBe(vmadKey(c, undefined, "QUST"));
    expect(vmadKey(a, undefined, "QUST")).not.toContain("#x:");
  });

  it("range les champs d'une référence dans l'ordre des membres de xEdit", () => {
    const rank = memberOrder("REFR");
    expect(rank).not.toBeNull();
    expect(rank?.get("XNDP")).toBeLessThan(rank?.get("XOWN") ?? 0);
  });
});
