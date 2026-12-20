/**
 * Parité du parcours natif (addon Rust `mortex-native`, branché par le patch de `turbowalk`) avec
 * l'ancien repli JavaScript (`turbowalk/walk.js`) : mêmes lots, même ordre, mêmes valeurs, mêmes
 * erreurs. Ignoré si l'addon n'est pas compilé (`mac/mortex_native.sh`).
 */
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { turbowalkLinks, walkLinksFallback } from "./turbowalkLinks";

interface IRawEntry {
  filePath: string;
  isDirectory: boolean;
  size: number;
  length: number;
  mtime: Date;
}
type Walker = (
  target: string,
  callback: (entries: IRawEntry[]) => void,
  options?: object,
) => Promise<void>;

const req = createRequire(path.join(__dirname, "turbowalkNative.test.ts"));
const oldWalk = req("turbowalk/walk").default as Walker;
const patched = req("turbowalk") as { default: Walker };
const addon = req("turbowalk/walk_native").loadAddon() as object | null;

interface IOutcome {
  batches: Array<Array<[string, boolean, number, number, number]>>;
  error?: { code?: string; syscall?: string; path?: string; message: string };
}

async function run(walker: Walker, target: string, options?: object): Promise<IOutcome> {
  const batches: IOutcome["batches"] = [];
  try {
    await walker(
      target,
      (entries) =>
        batches.push(
          entries.map((e) => [e.filePath, e.isDirectory, e.size, e.length, e.mtime.getTime()]),
        ),
      options,
    );
    return { batches };
  } catch (err) {
    const e = err as NodeJS.ErrnoException;
    return {
      batches,
      error: { code: e.code, syscall: e.syscall, path: e.path, message: e.message },
    };
  }
}

describe.skipIf(process.platform === "win32" || addon === null)(
  "parcours natif (turbowalk)",
  () => {
    let tmp: string;
    const dir = (...parts: string[]) => path.join(tmp, ...parts);

    async function expectSame(target: string, options?: object) {
      const before = await run(oldWalk, target, options);
      const after = await run(patched.default, target, options);
      expect(after).toEqual(before);
      return after;
    }

    beforeAll(() => {
      tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "mortex-walk-native-")));

      // arborescence ordinaire, dossier vide, fichiers cachés
      fs.mkdirSync(dir("basic", "a", "b"), { recursive: true });
      fs.mkdirSync(dir("basic", "empty"));
      fs.mkdirSync(dir("basic", "z"));
      fs.writeFileSync(dir("basic", "a", "one.txt"), "un");
      fs.writeFileSync(dir("basic", "a", "b", "two.txt"), "deux deux");
      fs.writeFileSync(dir("basic", "z", ".DS_Store"), "");
      fs.writeFileSync(dir("basic", ".hidden"), "caché");
      fs.writeFileSync(dir("basic", "Zebra.txt"), "z");
      fs.writeFileSync(dir("basic", "apple.txt"), "a");
      fs.writeFileSync(dir("basic", "_underscore"), "_");

      // noms accentués (NFC et NFD), espaces, caractères rares
      fs.mkdirSync(dir("names"));
      for (const name of [
        "caf\u00e9.txt".normalize("NFC"),
        "sp ace.txt",
        "ha#sh $dollar 'quote'.txt",
        "日本語.txt",
        "\u{1f600}.txt",
        "Grüße",
      ]) {
        fs.writeFileSync(dir("names", name), name);
      }
      fs.mkdirSync(dir("names", "dossieré"));
      fs.writeFileSync(dir("names", "dossieré", "in.txt"), "x");
      // APFS ne distingue pas NFC et NFD à la recherche mais garde la forme de création : un
      // dossier à part pour le NFD, sans quoi ce nom retomberait sur le fichier NFC
      fs.mkdirSync(dir("names-nfd"));
      fs.writeFileSync(dir("names-nfd", "café.txt".normalize("NFD")), "nfd");

      // liens symboliques : valides, cassé, boucle
      fs.mkdirSync(dir("links", "real"), { recursive: true });
      fs.writeFileSync(dir("links", "real", "f.txt"), "f");
      fs.symlinkSync(dir("links", "real"), dir("links", "to-dir"));
      fs.symlinkSync(dir("links", "real", "f.txt"), dir("links", "to-file"));
      fs.symlinkSync(dir("links", "nowhere"), dir("links", "broken"));
      fs.symlinkSync(".", dir("links", "loop"));

      // liens physiques
      fs.mkdirSync(dir("hard"));
      fs.writeFileSync(dir("hard", "a"), "x");
      fs.linkSync(dir("hard", "a"), dir("hard", "b"));

      // dossier à plat et imbrication profonde
      fs.mkdirSync(dir("flat"));
      for (let i = 0; i < 4000; ++i) {
        fs.writeFileSync(dir("flat", `f${i}.dat`), String(i));
      }
      let deep = dir("deep");
      fs.mkdirSync(deep);
      for (let i = 0; i < 40; ++i) {
        deep = path.join(deep, `n${i}`);
        fs.mkdirSync(deep);
        fs.writeFileSync(path.join(deep, "leaf.txt"), String(i));
      }

      // répertoire vide et fichier à la place d'un dossier
      fs.mkdirSync(dir("vide"));
      fs.writeFileSync(dir("fichier.txt"), "pas un dossier");
    });

    afterAll(() => {
      // remet les droits avant le nettoyage
      try {
        fs.chmodSync(dir("locked", "secret"), 0o755);
      } catch {
        // rien à remettre
      }
      fs.rmSync(tmp, { recursive: true, force: true });
    });

    it("liste le même résultat qu'avant sur une arborescence ordinaire", async () => {
      const result = await expectSame(dir("basic"));
      expect(result.batches.length).toBeGreaterThan(3);
      expect(result.error).toBeUndefined();
    });

    it("garde les noms NFC et NFD octet pour octet, comme fs.readdir", async () => {
      for (const name of ["names", "names-nfd"]) {
        const result = await expectSame(dir(name));
        const natives = result.batches[0].map(([p]) => Buffer.from(path.basename(p)));
        const onDisk = fs.readdirSync(dir(name)).map((n) => Buffer.from(n));
        expect(natives).toEqual(onDisk);
      }
    });

    it("liste les liens symboliques sans les suivre, y compris cassé et en boucle", async () => {
      const result = await expectSame(dir("links"));
      const names = result.batches.flat().map(([p]) => path.relative(dir("links"), p));
      expect(names).toContain("broken");
      expect(names).toContain("loop");
    });

    it("rend les mêmes entrées pour des liens physiques", async () => {
      await expectSame(dir("hard"));
    });

    it("traite un dossier de 4 000 fichiers et une imbrication de 40 niveaux", async () => {
      await expectSame(dir("flat"));
      await expectSame(dir("deep"));
    });

    it("rend un lot vide pour un dossier vide ou absent", async () => {
      const empty = await expectSame(dir("vide"));
      expect(empty).toEqual({ batches: [[]] });
      const absent = await expectSame(dir("absent"));
      expect(absent).toEqual({ batches: [[]] });
      await expectSame("");
    });

    it("rejette de la même façon quand la cible est un fichier", async () => {
      const result = await expectSame(dir("fichier.txt"));
      expect(result.error?.code).toBe("ENOTDIR");
      expect(result.error?.syscall).toBe("scandir");
    });

    it.skipIf(process.getuid?.() === 0)(
      "rejette de la même façon, après les lots précédents, sur un dossier illisible",
      async () => {
        fs.mkdirSync(dir("locked", "ok"), { recursive: true });
        fs.writeFileSync(dir("locked", "ok", "x.txt"), "x");
        fs.mkdirSync(dir("locked", "secret"));
        fs.writeFileSync(dir("locked", "secret", "s.txt"), "s");
        fs.mkdirSync(dir("locked", "zz"));
        fs.chmodSync(dir("locked", "secret"), 0o000);
        const result = await expectSame(dir("locked"));
        expect(result.error?.code).toBe("EACCES");
        expect(result.batches.length).toBeGreaterThan(1);
      },
    );

    it("accepte une cible avec barre finale, point ou chemin relatif", async () => {
      await expectSame(`${dir("basic")}/`);
      await expectSame(`${dir("basic")}/./a/`);
      await expectSame(path.relative(process.cwd(), dir("basic")));
    });

    it("n'applique pas les options, comme l'ancien parcours", async () => {
      // walk.js ignore recurse, skipHidden, skipLinks… : le natif reste identique à lui
      await expectSame(dir("basic"), { recurse: false, skipHidden: true, skipLinks: true });
    });

    describe("mode détails (turbowalkLinks)", () => {
      interface IDetailed {
        filePath: string;
        isDirectory: boolean;
        isReparsePoint?: boolean;
        size: number;
        mtime: number | Date;
        linkCount?: number;
        idStr?: string;
      }

      async function detailed(
        fn: typeof turbowalkLinks,
        target: string,
        options?: { recurse?: boolean; skipHidden?: boolean },
      ) {
        const batches: IDetailed[][] = [];
        let error: string | undefined;
        try {
          await fn(target, (entries) => batches.push(entries as unknown as IDetailed[]), options);
        } catch (err) {
          error = (err as NodeJS.ErrnoException).code;
        }
        return { batches, error };
      }

      for (const [label, options] of [
        ["par défaut (cachés ignorés)", undefined],
        ["cachés inclus", { skipHidden: false }],
        ["sans descente", { recurse: false, skipHidden: false }],
      ] as const) {
        it(`rend les mêmes lots que le parcours JavaScript, ${label}`, async () => {
          for (const name of ["basic", "names", "links", "hard", "deep", "vide", "absent"]) {
            const before = await detailed(walkLinksFallback, dir(name), options);
            const after = await detailed(turbowalkLinks, dir(name), options);
            expect(after).toEqual(before);
          }
        });
      }

      it("donne linkCount et idStr identiques pour deux liens physiques", async () => {
        const { batches } = await detailed(turbowalkLinks, dir("hard"));
        const files = batches.flat().filter((e) => !e.isDirectory);
        expect(files).toHaveLength(2);
        expect(files[0].linkCount).toBe(2);
        expect(files[0].idStr).toBe(files[1].idStr);
      });

      it("rejette comme le parcours JavaScript quand la cible est un fichier", async () => {
        const before = await detailed(walkLinksFallback, dir("fichier.txt"));
        const after = await detailed(turbowalkLinks, dir("fichier.txt"));
        expect(after).toEqual(before);
        expect(after.error).toBe("ENOTDIR");
      });
    });

    it("retombe sur l'ancien parcours quand MORTEX_NO_NATIVE_WALK=1", () => {
      const script = `
        const tw = require(${JSON.stringify(req.resolve("turbowalk"))});
        const native = require(${JSON.stringify(req.resolve("turbowalk/walk_native"))});
        const out = [];
        tw.default(${JSON.stringify(dir("basic"))}, (e) => out.push(...e.map((x) => x.filePath)))
          .then(() => console.log(JSON.stringify({ addon: native.loadAddon() === null, n: out.length })));
      `;
      const run1 = spawnSync(process.execPath, ["-e", script], {
        env: { ...process.env, MORTEX_NO_NATIVE_WALK: "1" },
        encoding: "utf8",
      });
      expect(run1.status).toBe(0);
      const parsed = JSON.parse(run1.stdout.trim().split("\n").pop() ?? "{}") as {
        addon: boolean;
        n: number;
      };
      expect(parsed.addon).toBe(true);
      expect(parsed.n).toBeGreaterThan(5);
    });
  },
);
