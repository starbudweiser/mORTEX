import { createHash } from "crypto";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { LEDGER_NAME, cloneDuplicates, findDuplicates } from "./dedupe";

describe("dedupe by clones", () => {
  let tmp: string;
  const write = (rel: string, text: string) => {
    const file = path.join(tmp, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return file;
  };

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mortex-dedupe-"));
  });
  afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

  it("finds identical files across mods and turns them into clones", async () => {
    const texture = "x".repeat(2000);
    write("ModA v1/textures/rock.dds", texture);
    write("ModA v2/textures/rock.dds", texture);
    write("Pack/textures/rock_copy.dds", texture);
    write("ModB/textures/other.dds", "y".repeat(2000));
    write("ModB/small.txt", "x");
    // déjà un lien vers le même fichier : rien à regagner
    fs.linkSync(path.join(tmp, "ModA v1/textures/rock.dds"), path.join(tmp, "linked.dds"));

    const found = await findDuplicates(tmp, 1000);
    expect(found.groups).toHaveLength(1);
    expect(found.groups[0].map((file) => path.relative(tmp, file))).toEqual([
      "ModA v1/textures/rock.dds",
      "ModA v2/textures/rock.dds",
      "Pack/textures/rock_copy.dds",
    ]);
    expect(found).toMatchObject({ savings: 4000, files: 2 });

    expect(await cloneDuplicates(found.groups, tmp)).toBe(4000);
    for (const file of found.groups[0]) {
      expect(fs.readFileSync(file, "utf8")).toBe(texture);
    }
    // les clones ne sont plus proposés une seconde fois
    expect(await findDuplicates(tmp, 1000)).toEqual({ groups: [], savings: 0, files: 0 });
    // une copie neuve du même fichier se clone sur les clones existants
    write("Later/rock.dds", texture);
    const again = await findDuplicates(tmp, 1000);
    expect(again.files).toBe(1);
    expect(path.relative(tmp, again.groups[0][0])).toBe("ModA v1/textures/rock.dds");
    // un clone se sépare quand on le modifie
    fs.writeFileSync(found.groups[0][1], "changed");
    // (le fichier modifié sort du groupe ; reste la copie neuve « Later »)
    expect((await findDuplicates(tmp, 1000)).files).toBe(1);
    expect(fs.readFileSync(found.groups[0][0], "utf8")).toBe(texture);
    expect(fs.readdirSync(path.join(tmp, "ModA v2/textures"))).toEqual(["rock.dds"]);
  });
  const writeBuffer = (rel: string, data: Buffer) => {
    const file = path.join(tmp, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    return file;
  };
  const relGroups = (groups: string[][]) =>
    groups.map((group) => group.map((file) => path.relative(tmp, file)));

  it("ne confond pas des fichiers qui ne diffèrent qu'après les 64 premiers Ko", async () => {
    const base = Buffer.alloc(200 * 1024, 7);
    const lateChange = Buffer.from(base);
    lateChange[150 * 1024] = 9;
    const earlyChange = Buffer.from(base);
    earlyChange[10] = 9;
    writeBuffer("a/one.bin", base);
    writeBuffer("b/same.bin", base);
    writeBuffer("c/late.bin", lateChange);
    writeBuffer("d/early.bin", earlyChange);

    const found = await findDuplicates(tmp, 1000);
    expect(relGroups(found.groups)).toEqual([["a/one.bin", "b/same.bin"]]);
    expect(found).toMatchObject({ files: 1, savings: 200 * 1024 });
  });

  it("donne les mêmes groupes qu'un hachage complet naïf", async () => {
    const variants = [0, 1, 2, 3, 4, 5].map((n) => {
      const data = Buffer.alloc(130 * 1024, 3);
      // les variantes 0 à 2 ne diffèrent qu'après 64 Ko, les suivantes dès le début
      data[n < 3 ? 100 * 1024 + n : n] = 200 + n;
      return data;
    });
    const sizes = [70 * 1024, 130 * 1024];
    const all: string[] = [];
    for (let i = 0; i < 36; i++) {
      const data = variants[(i * 7) % variants.length];
      const sized = i % 3 === 0 ? data.subarray(0, sizes[0]) : data;
      all.push(writeBuffer(`mod${i % 5}/file${i}.bin`, Buffer.from(sized)));
    }
    const expected = new Map<string, string[]>();
    for (const file of all) {
      const content = fs.readFileSync(file);
      const key = `${content.length}:${createHash("sha256").update(content).digest("hex")}`;
      expected.set(key, [...(expected.get(key) ?? []), file]);
    }
    const naive = [...expected.values()]
      .filter((group) => group.length >= 2)
      .map((group) => group.sort().map((file) => path.relative(tmp, file)))
      .sort();

    const found = await findDuplicates(tmp, 1000);
    expect(relGroups(found.groups).sort()).toEqual(naive);
  });

  it("regroupe plus de fichiers que le nombre de lectures simultanées", async () => {
    const data = Buffer.alloc(100 * 1024, 5);
    for (let i = 0; i < 12; i++) writeBuffer(`copy${String(i).padStart(2, "0")}/f.bin`, data);
    writeBuffer("other/f.bin", Buffer.alloc(100 * 1024, 6));
    const found = await findDuplicates(tmp, 1000);
    expect(found.groups).toHaveLength(1);
    expect(found.groups[0]).toHaveLength(12);
    expect(found.files).toBe(11);
  });

  it("garde les empreintes des fichiers clonés et ne les relit plus", async () => {
    const texture = Buffer.alloc(100 * 1024, 4);
    const files = ["A/t.dds", "B/t.dds", "C/t.dds"].map((rel) => writeBuffer(rel, texture));
    const first = await findDuplicates(tmp, 1000);
    await cloneDuplicates(first.groups, tmp);
    // seconde analyse : relit les clones une fois et note leurs empreintes
    expect((await findDuplicates(tmp, 1000)).files).toBe(0);
    const ledger = JSON.parse(fs.readFileSync(path.join(tmp, LEDGER_NAME), "utf8")) as Record<
      string,
      unknown[]
    >;
    expect(Object.keys(ledger).sort()).toEqual(["A/t.dds", "B/t.dds", "C/t.dds"]);
    expect(Object.values(ledger).every((entry) => entry.length === 4)).toBe(true);

    if (process.getuid?.() !== 0) {
      // illisibles : seules les empreintes du registre permettent encore de reconnaître la copie neuve
      for (const file of files) fs.chmodSync(file, 0o000);
      writeBuffer("Later/t.dds", texture);
      const again = await findDuplicates(tmp, 1000);
      expect(again.files).toBe(1);
      expect(path.relative(tmp, again.groups[0][0])).toBe("A/t.dds");
      for (const file of files) fs.chmodSync(file, 0o644);
    }
  });

  it("ne fait plus confiance aux empreintes d'un clone modifié", async () => {
    const texture = Buffer.alloc(100 * 1024, 4);
    const files = ["A/t.dds", "B/t.dds"].map((rel) => writeBuffer(rel, texture));
    await cloneDuplicates((await findDuplicates(tmp, 1000)).groups, tmp);
    await findDuplicates(tmp, 1000); // note les empreintes
    // modifié sans changer de taille : la date change, les anciennes empreintes ne valent plus
    fs.writeFileSync(files[1], Buffer.alloc(100 * 1024, 8));
    fs.utimesSync(files[1], new Date(), new Date(Date.now() + 5000));
    writeBuffer("Later/t.dds", texture);
    const found = await findDuplicates(tmp, 1000);
    expect(relGroups(found.groups)).toEqual([["A/t.dds", "Later/t.dds"]]);
  });
});
