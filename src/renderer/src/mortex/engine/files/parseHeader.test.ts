import { describe, expect, it, vi } from "vitest";

vi.mock("@/extensions/ini_editor/bsaRead", () => ({
  readFromBsa: vi.fn(),
  listBsaEntries: vi.fn(),
}));

import { parseHeader } from "./filesApi";

describe("parseHeader", () => {
  it("reads a DX10 DDS header", () => {
    const h = Buffer.alloc(148);
    h.write("DDS ", 0, "latin1");
    h.writeUInt32LE(2048, 12);
    h.writeUInt32LE(1024, 16);
    h.writeUInt32LE(12, 28);
    h.writeUInt32LE(0x4, 80);
    h.write("DX10", 84, "latin1");
    h.writeUInt32LE(98, 128);
    expect(parseHeader("a.dds", h)).toEqual({
      format: "DDS · BC7",
      detail: "1024 × 2048 · 12 mipmaps",
    });
  });

  it("reads a DXT5 DDS header", () => {
    const h = Buffer.alloc(128);
    h.write("DDS ", 0, "latin1");
    h.writeUInt32LE(512, 12);
    h.writeUInt32LE(512, 16);
    h.writeUInt32LE(0, 28);
    h.writeUInt32LE(0x4, 80);
    h.write("DXT5", 84, "latin1");
    expect(parseHeader("b.DDS", h).format).toBe("DDS · BC3");
  });

  it("reads the version and block count of a NIF", () => {
    const line = Buffer.from("Gamebryo File Format, Version 20.2.0.7\n", "latin1");
    const rest = Buffer.alloc(13);
    rest.writeUInt32LE(0x14020007, 0);
    rest.writeUInt8(1, 4);
    rest.writeUInt32LE(12, 5);
    rest.writeUInt32LE(186, 9);
    expect(parseHeader("skeleton.nif", Buffer.concat([line, rest]))).toEqual({
      format: "NIF · 20.2.0.7",
      blocks: 186,
    });
  });
});
