import { describe, expect, it } from "vitest";

import { checkDds, checkFile, checkNif } from "./fileCheck";

function dds(opts: {
  w: number;
  h: number;
  mips: number;
  fourCC?: string;
  dxgi?: number;
  rgbBits?: number;
}): Buffer {
  const h = Buffer.alloc(148);
  h.write("DDS ", 0, "latin1");
  h.writeUInt32LE(opts.h, 12);
  h.writeUInt32LE(opts.w, 16);
  h.writeUInt32LE(opts.mips, 28);
  if (opts.rgbBits !== undefined) {
    h.writeUInt32LE(0x40, 80);
    h.writeUInt32LE(opts.rgbBits, 88);
  } else {
    h.writeUInt32LE(0x4, 80);
    h.write(opts.dxgi !== undefined ? "DX10" : (opts.fourCC ?? "DXT1"), 84, "latin1");
    if (opts.dxgi !== undefined) h.writeUInt32LE(opts.dxgi, 128);
  }
  return h;
}

/** taille exacte d'un DDS compressé avec toutes ses mipmaps */
function bcSize(w: number, h: number, mips: number, block: number, header: number) {
  let total = header;
  for (let i = 0; i < mips; i++) {
    total +=
      Math.max(1, Math.ceil((w >> i || 1) / 4)) * Math.max(1, Math.ceil((h >> i || 1) / 4)) * block;
  }
  return total;
}

describe("checkDds", () => {
  it("accepts a complete BC7 texture", () => {
    const size = bcSize(2048, 2048, 12, 16, 148);
    expect(
      checkDds(dds({ w: 2048, h: 2048, mips: 12, dxgi: 98 }), size, "textures/a.dds"),
    ).toBeUndefined();
  });

  it("flags a truncated texture with the expected and actual sizes", () => {
    const size = bcSize(2048, 2048, 12, 16, 148);
    const found = checkDds(dds({ w: 2048, h: 2048, mips: 12, dxgi: 98 }), size - 1000, "t/a.dds");
    expect(found).toMatchObject({
      rule: "ddsTruncated",
      level: "crash",
      data: { format: "BC7", expected: size, actual: size - 1000 },
    });
  });

  it("flags a file that is not a DDS", () => {
    expect(checkDds(Buffer.from("PNG nope"), 8, "t/a.dds")?.rule).toBe("ddsUnreadable");
  });

  it("flags compressed sides that are not multiples of 4", () => {
    const size = bcSize(250, 250, 1, 16, 128);
    expect(
      checkDds(dds({ w: 250, h: 250, mips: 1, fourCC: "DXT5" }), size, "t/candle.dds"),
    ).toMatchObject({
      rule: "ddsNotMultipleOf4",
      level: "watch",
    });
  });

  it("flags a large texture without mipmaps, but not in interface/", () => {
    const size = bcSize(2048, 2048, 1, 8, 128);
    const head = dds({ w: 2048, h: 2048, mips: 1, fourCC: "DXT1" });
    expect(checkDds(head, size, "textures/rug.dds")?.rule).toBe("ddsNoMipmaps");
    expect(checkDds(head, size, "interface/map.dds")).toBeUndefined();
    expect(checkDds(head, size, "Shaders/NightEye/mask.dds")).toBeUndefined();
    expect(checkDds(head, size, "textures/sky/clouds.dds")).toBeUndefined();
    expect(checkDds(head, size, "Textures/terrain/tamriel.dds")).toBeUndefined();
  });

  it("computes uncompressed sizes from the bit count", () => {
    const head = dds({ w: 256, h: 256, mips: 1, rgbBits: 32 });
    expect(checkDds(head, 128 + 256 * 256 * 4, "t/a.dds")).toBeUndefined();
    expect(checkDds(head, 128 + 1000, "t/a.dds")?.rule).toBe("ddsTruncated");
  });
});

function nif(user: number, bs: number, types: string[] = ["BSFadeNode", "NiTriShape"]): Buffer {
  const line = Buffer.from("Gamebryo File Format, Version 20.2.0.7\n", "latin1");
  const rest = Buffer.alloc(17);
  rest.writeUInt32LE(0x14020007, 0);
  rest.writeUInt8(1, 4);
  rest.writeUInt32LE(user, 5);
  rest.writeUInt32LE(42, 9);
  rest.writeUInt32LE(bs, 13);
  const strings = Buffer.from([0, 0, 0]);
  const count = Buffer.alloc(2);
  count.writeUInt16LE(types.length, 0);
  const list = types.map((t) => {
    const len = Buffer.alloc(4);
    len.writeUInt32LE(t.length, 0);
    return Buffer.concat([len, Buffer.from(t, "latin1")]);
  });
  return Buffer.concat([line, rest, strings, count, ...list]);
}

describe("checkNif", () => {
  it("accepts a Skyrim SE mesh", () => {
    expect(checkNif(nif(12, 100))).toBeUndefined();
  });

  it("flags a static Skyrim LE mesh as one to keep an eye on", () => {
    expect(checkNif(nif(12, 83))).toMatchObject({
      rule: "nifLegacy",
      level: "watch",
      data: { bsVersion: 83 },
    });
  });

  it("flags a skinned Skyrim LE mesh as one that crashes", () => {
    expect(
      checkNif(nif(12, 83, ["NiNode", "NiTriShape", "BSDismemberSkinInstance"])),
    ).toMatchObject({ rule: "nifLegacySkinned", level: "crash" });
  });

  it("flags something that is not a NIF", () => {
    expect(checkNif(Buffer.from("hello\nworld"))?.rule).toBe("nifUnreadable");
  });

  it("only checks .dds and .nif files", () => {
    expect(checkFile("scripts/a.pex", Buffer.from("x"), 1)).toBeUndefined();
  });
});
