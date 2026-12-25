import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { makeMasker } from "../report/problemReport";
import { checkedPlugins, findUnchecked, readMasters } from "./uncheckedGuard";

/** en-tête TES4 minimal avec ses maîtres */
function tes4(masters: string[]): Buffer {
  const subs = Buffer.concat(
    masters.flatMap((m) => {
      const data = Buffer.from(`${m}\0`, "latin1");
      const head = Buffer.alloc(6);
      head.write("MAST", 0, "latin1");
      head.writeUInt16LE(data.length, 4);
      const dataSub = Buffer.alloc(14);
      dataSub.write("DATA", 0, "latin1");
      dataSub.writeUInt16LE(8, 4);
      return [head, data, dataSub];
    }),
  );
  const rec = Buffer.alloc(24);
  rec.write("TES4", 0, "latin1");
  rec.writeUInt32LE(subs.length, 4);
  return Buffer.concat([rec, subs]);
}

let data: string;
beforeEach(async () => {
  data = path.join(await mkdtemp(path.join(tmpdir(), "mortex-unchecked-")), "Data");
  await mkdir(data, { recursive: true });
  await writeFile(path.join(data, "Skyrim.esm"), tes4([]));
  await writeFile(path.join(data, "SkyUI_SE.esp"), tes4(["Skyrim.esm"]));
  await writeFile(path.join(data, "Armors - Patch.esp"), tes4(["Skyrim.esm", "Armors.esp"]));
  await writeFile(path.join(data, "UI - Patch.esp"), tes4(["Skyrim.esm", "SkyUI_SE.esp"]));
  await writeFile(path.join(data, "Weather.esp"), tes4(["Skyrim.esm"]));
});
afterEach(async () => {
  await rm(path.dirname(data), { recursive: true, force: true });
});

describe("plugins unchecked by the game", () => {
  it("reads checked plugins and TES4 masters", () => {
    expect(checkedPlugins("# x\n*A.esp\nB.esp\n *C.esm \n")).toEqual(["A.esp", "C.esm"]);
    expect(readMasters(tes4(["Skyrim.esm", "Update.esm"]))).toEqual(["Skyrim.esm", "Update.esm"]);
    expect(readMasters(Buffer.from("nope"))).toBeUndefined();
  });

  it("finds what the game unchecked, with the reason", async () => {
    const before = ["SkyUI_SE.esp", "Armors - Patch.esp", "UI - Patch.esp", "Weather.esp"];
    // SkyUI_SE.esp décoché par l'utilisateur ? non : par le jeu ; il reste présent dans Data
    const after = ["Weather.esp"];
    const lost = await findUnchecked(
      before,
      after,
      data,
      () => true,
      new Set(["skyrim.esm", "update.esm"]),
    );
    expect(lost).toEqual([
      { name: "SkyUI_SE.esp", reason: { kind: "unknown" } },
      { name: "Armors - Patch.esp", reason: { kind: "missingMaster", master: "Armors.esp" } },
      { name: "UI - Patch.esp", reason: { kind: "disabledMaster", master: "SkyUI_SE.esp" } },
    ]);
  });
});

describe("report masking", () => {
  it("masks the home folder, users and volume names", () => {
    const m = makeMasker("/Users/stephan", ["stephan"], ["crossover"]);
    const out = m.mask(
      '/Volumes/SAMSUNG T7/Crossover/drive_c/users/crossover/Documents/x.log and /Users/stephan/Library, "type": "crossover", by stephan',
    );
    expect(out).toBe(
      '/Volumes/[disque]/Crossover/drive_c/users/[utilisateur]/Documents/x.log and [maison]/Library, "type": "crossover", by [utilisateur]',
    );
    expect(m.count()).toBeGreaterThanOrEqual(3);
  });

  it("masks disk and user names in Windows-style paths", () => {
    const m = makeMasker("/Users/stephan", ["stephan"], ["crossover"]);
    const out = m.mask(String.raw`Z:\Volumes\SAMSUNG T7\x.log C:\\users\\crossover\\Documents`);
    expect(out).toBe(String.raw`Z:\Volumes\[disque]\x.log C:\\users\\[utilisateur]\\Documents`);
  });
});
