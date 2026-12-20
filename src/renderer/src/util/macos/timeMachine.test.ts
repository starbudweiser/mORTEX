import * as fs from "fs";
import * as os from "os";
import * as path from "path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  canClone,
  cloneMethod,
  createSnapshot,
  deleteSnapshot,
  type ISnapshot,
  listSnapshots,
  restoreFiles,
  snapshotsToPrune,
} from "./timeMachine";

const HOUR = 3600 * 1000;

/** `mortex-clone` compilé par mac/mortex_clone.sh (ou cargo build --release dans mac/rust/mortex-clone) */
const NATIVE_BIN = [
  process.env.MORTEX_CLONE_BIN,
  ...["mac/native/out/mortex-clone", "mac/rust/mortex-clone/target/release/mortex-clone"].map(
    (rel) => path.resolve(__dirname, "../../../../..", rel),
  ),
].find((file): file is string => file !== undefined && fs.existsSync(file));

/** règle la méthode de clonage pour un test : `mortex-clone` (native) ou `cp` seul */
function setCloneMethod(native: boolean): () => void {
  const saved = { no: process.env.MORTEX_NO_NATIVE_CLONE, bin: process.env.MORTEX_CLONE_BIN };
  if (native) {
    delete process.env.MORTEX_NO_NATIVE_CLONE;
    process.env.MORTEX_CLONE_BIN = NATIVE_BIN;
  } else {
    process.env.MORTEX_NO_NATIVE_CLONE = "1";
  }
  return () => {
    for (const [name, value] of [
      ["MORTEX_NO_NATIVE_CLONE", saved.no],
      ["MORTEX_CLONE_BIN", saved.bin],
    ] as const) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
}

// toute la suite tourne avec chaque méthode : mêmes attentes, mêmes résultats
describe("time machine (cp)", () => timeMachineSuite(false));
(NATIVE_BIN === undefined ? describe.skip : describe)("time machine (mortex-clone)", () =>
  timeMachineSuite(true),
);

function timeMachineSuite(native: boolean) {
  let restoreEnv: () => void;
  let tmp: string;
  let data: string;
  let staging: string;
  let ini: string;
  let root: string;

  const write = (file: string, text: string) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  const read = (file: string) => fs.readFileSync(file, "utf8");

  beforeEach(() => {
    restoreEnv = setCloneMethod(native);
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mortex-tm-"));
    data = path.join(tmp, "game", "Data");
    staging = path.join(tmp, "staging");
    ini = path.join(tmp, "My Games", "Skyrim.ini");
    root = path.join(tmp, "snapshots");
    write(path.join(data, "Skyrim.esm"), "base");
    write(path.join(data, "meshes", "body.nif"), "bodyslide v1");
    write(path.join(staging, "ModA", "a.esp"), "a v1");
    fs.linkSync(path.join(staging, "ModA", "a.esp"), path.join(data, "a.esp"));
    write(ini, "[Display]\nfov=70\n");
  });

  afterEach(() => {
    restoreEnv();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it("leaves out a mod that is still being installed", async () => {
    write(path.join(staging, "ModB.installing", "b.esp"), "half extracted");
    write(path.join(staging, ".hidden", "h.txt"), "hidden");

    const snapshot = await take(1 * HOUR);

    const kept = fs.readdirSync(path.join(root, snapshot.id, "staging")).sort();
    expect(kept).toEqual([".hidden", "ModA"]);
    expect(cloneMethod()).toBe(native ? "native" : "cp");
  });

  const take = (now: number) =>
    createSnapshot(root, {
      reason: "manual",
      gameId: "skyrimse",
      profileId: "p1",
      profileName: "Default",
      managed: ["a.esp"],
      mods: { ModA: { id: "ModA" } },
      modState: { ModA: { enabled: true } },
      dataPath: data,
      stagingPath: staging,
      configFiles: [ini, path.join(tmp, "missing.ini")],
      now,
    });

  it("brings back Data, the mods and the INI exactly as they were", async () => {
    expect(await canClone([data, staging, tmp])).toBe(true);
    const snapshot = await take(Date.now());
    expect(snapshot).toMatchObject({ modCount: 1, enabledCount: 1 });
    expect(snapshot.config).toHaveLength(1);

    // la suite : un outil réécrit une sortie, un mod change, l'INI aussi, un fichier apparaît
    write(path.join(data, "meshes", "body.nif"), "bodyslide v2");
    write(path.join(data, "Nemesis.hkx"), "new");
    fs.rmSync(path.join(staging, "ModA"), { recursive: true });
    write(path.join(staging, "ModB", "b.esp"), "b");
    write(ini, "[Display]\nfov=90\n");
    // la purge retire les fichiers déployés
    fs.rmSync(path.join(data, "a.esp"));

    await restoreFiles(root, snapshot, { dataPath: data, stagingPath: staging });

    expect(read(path.join(data, "meshes", "body.nif"))).toBe("bodyslide v1");
    expect(fs.existsSync(path.join(data, "Nemesis.hkx"))).toBe(false);
    expect(read(path.join(data, "Skyrim.esm"))).toBe("base");
    // déployé à l'époque : laissé au déploiement qui suit
    expect(fs.existsSync(path.join(data, "a.esp"))).toBe(false);
    expect(read(path.join(staging, "ModA", "a.esp"))).toBe("a v1");
    expect(fs.existsSync(path.join(staging, "ModB"))).toBe(false);
    expect(read(ini)).toBe("[Display]\nfov=70\n");
    // l'instantané lui-même n'a pas bougé
    expect((await listSnapshots(root)).map((s) => s.id)).toEqual([snapshot.id]);
  });

  it("lists the newest first and deletes", async () => {
    const now = Date.now();
    const older = await take(now - HOUR);
    const newer = await take(now);
    expect((await listSnapshots(root)).map((s) => s.id)).toEqual([newer.id, older.id]);
    await deleteSnapshot(root, older.id);
    expect((await listSnapshots(root)).map((s) => s.id)).toEqual([newer.id]);
  });

  it("keeps everything for a day, then the latest of each day for two weeks", () => {
    const now = new Date(2026, 9, 27, 20, 0).getTime();
    const at = (hoursAgo: number) =>
      ({ id: `${hoursAgo}h`, created: now - hoursAgo * HOUR }) as ISnapshot;
    const snapshots = [at(1), at(5), at(23), at(30), at(31), at(50), at(24 * 15)];
    expect(
      snapshotsToPrune(snapshots, now)
        .map((s) => s.id)
        .sort(),
    ).toEqual(["31h", "360h"]);
  });
}

// ce que `mortex-clone` doit rendre à l'identique de `cp -cRp` : le contenu, les droits, les dates,
// les liens, les attributs étendus et l'indépendance des copies (un lien physique devient deux fichiers)
describe.skipIf(NATIVE_BIN === undefined)("mortex-clone compared with cp", () => {
  let tmp: string;
  let restoreEnv: () => void;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mortex-clone-"));
  });
  afterEach(() => {
    restoreEnv?.();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  /** décrit chaque entrée d'un arbre : type, droits, date, contenu ou cible du lien, liens physiques */
  function describeTree(dir: string): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    const visit = (current: string) => {
      for (const name of fs.readdirSync(current).sort()) {
        const full = path.join(current, name);
        const rel = path.relative(dir, full);
        const stat = fs.lstatSync(full);
        if (stat.isSymbolicLink()) {
          out[rel] = { type: "link", target: fs.readlinkSync(full) };
        } else if (stat.isDirectory()) {
          out[rel] = { type: "dir", mode: stat.mode, mtime: Math.floor(stat.mtimeMs / 1000) };
          visit(full);
        } else {
          out[rel] = {
            type: "file",
            mode: stat.mode,
            mtime: Math.floor(stat.mtimeMs / 1000),
            size: stat.size,
            text: fs.readFileSync(full, "utf8"),
            nlink: stat.nlink,
          };
        }
      }
    };
    visit(dir);
    return out;
  }

  function makeTree(base: string) {
    const put = (rel: string, text: string) => {
      const file = path.join(base, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
      return file;
    };
    const first = put("sub/a.txt", "a");
    fs.chmodSync(first, 0o640);
    fs.utimesSync(first, new Date(2020, 0, 2, 3, 4), new Date(2020, 0, 2, 3, 4));
    put("sub/deep/b.bin", "b");
    put("Café é/é.txt", "accent");
    put("Café NFD/e.txt", "nfd");
    put(".hidden", "h");
    put("ModB.installing/half.txt", "pas fini");
    fs.mkdirSync(path.join(base, "empty"));
    fs.linkSync(first, path.join(base, "hard.txt"));
    fs.symlinkSync("sub/a.txt", path.join(base, "link_ok"));
    fs.symlinkSync("/nonexistent/cible", path.join(base, "link_broken"));
    const big = put("big.bin", "");
    fs.writeFileSync(big, Buffer.alloc(5 * 1024 * 1024, 7));
  }

  const snapshotOf = (dataPath: string, stagingPath: string, snapshots: string) =>
    createSnapshot(snapshots, {
      reason: "manual",
      gameId: "skyrimse",
      profileId: "p1",
      profileName: "Default",
      managed: [],
      mods: {},
      modState: {},
      dataPath,
      stagingPath,
      configFiles: [],
    });

  it("makes the same snapshot as cp", async () => {
    const data = path.join(tmp, "Data");
    const staging = path.join(tmp, "staging");
    makeTree(data);
    makeTree(staging);

    restoreEnv = setCloneMethod(false);
    const viaCp = await snapshotOf(data, staging, path.join(tmp, "snap-cp"));
    expect(cloneMethod()).toBe("cp");
    restoreEnv();
    restoreEnv = setCloneMethod(true);
    const viaNative = await snapshotOf(data, staging, path.join(tmp, "snap-native"));
    expect(cloneMethod()).toBe("native");

    for (const part of ["Data", "staging"]) {
      expect(describeTree(path.join(tmp, "snap-native", viaNative.id, part))).toEqual(
        describeTree(path.join(tmp, "snap-cp", viaCp.id, part)),
      );
    }
    // les copies sont indépendantes de l'original : un fichier lié en deux endroits devient deux fichiers
    expect(
      fs.lstatSync(path.join(tmp, "snap-native", viaNative.id, "Data", "hard.txt")).nlink,
    ).toBe(1);
    // une modification de l'original ne passe pas dans l'instantané
    fs.writeFileSync(path.join(data, "sub", "a.txt"), "changé");
    expect(
      fs.readFileSync(path.join(tmp, "snap-native", viaNative.id, "Data", "sub", "a.txt"), "utf8"),
    ).toBe("a");
  });

  it("falls back to cp when the executable fails", async () => {
    const broken = path.join(tmp, "mortex-clone-casse");
    fs.writeFileSync(broken, "#!/bin/sh\necho 'panne' >&2\nexit 2\n", { mode: 0o755 });
    const data = path.join(tmp, "Data");
    const staging = path.join(tmp, "staging");
    makeTree(data);
    makeTree(staging);

    restoreEnv = setCloneMethod(true);
    process.env.MORTEX_CLONE_BIN = broken;
    const snapshot = await snapshotOf(data, staging, path.join(tmp, "snap"));

    expect(cloneMethod()).toBe("cp");
    expect(
      fs.readFileSync(path.join(tmp, "snap", snapshot.id, "Data", "sub", "a.txt"), "utf8"),
    ).toBe("a");
    expect(fs.existsSync(path.join(tmp, "snap", snapshot.id, "staging", "ModB.installing"))).toBe(
      false,
    );
  });

  it("falls back to cp when the executable is missing", async () => {
    const data = path.join(tmp, "Data");
    const staging = path.join(tmp, "staging");
    makeTree(data);
    makeTree(staging);

    restoreEnv = setCloneMethod(true);
    process.env.MORTEX_CLONE_BIN = path.join(tmp, "n-existe-pas");
    const snapshot = await snapshotOf(data, staging, path.join(tmp, "snap"));

    expect(cloneMethod()).toBe("cp");
    expect(fs.existsSync(path.join(tmp, "snap", snapshot.id, "Data", "big.bin"))).toBe(true);
  });
});
