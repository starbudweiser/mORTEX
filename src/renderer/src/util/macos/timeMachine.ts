/**
 * mORTEX (macOS) : machine à remonter le temps du modding. Un instantané clone en APFS (copie à
 * coût quasi nul, `cp -c`) le dossier Data, le dossier de préparation des mods et les fichiers de
 * configuration (INI, plugins.txt, loadorder.txt) ; l'état des mods est noté à côté.
 *
 * Interface :
 *  - canClone(paths): Promise<boolean>                    tous sur un même volume APFS
 *  - createSnapshot(root, input): Promise<ISnapshot>      <root>/<id>/{Data,staging,config,snapshot.json}
 *  - listSnapshots(root): Promise<ISnapshot[]>            du plus récent au plus ancien
 *  - snapshotsToPrune(snapshots, now): ISnapshot[]        façon Time Machine (voir KEEP_ALL_MS)
 *  - deleteSnapshot(root, id)
 *  - restoreFiles(root, snapshot, targets)                remet Data, la préparation et la config
 *
 * Les fichiers que mORTEX déploie (liens vers la préparation) sont clonés avec Data mais notés
 * dans `managed` : à la restauration ils sont retirés, le déploiement qui suit les recrée.
 * Ce qui est remplacé à la restauration part dans <root>/.trash, vidé ensuite.
 *
 * Le clonage passe d'abord par `mortex-clone` (mac/rust/mortex-clone), qui appelle `clonefile(2)`
 * sur chaque entrée : un dossier entier est cloné en un appel, environ 13 fois plus vite que
 * `cp -c`, qui clone fichier par fichier. Si l'exécutable manque ou échoue, `cp -cRp` reprend,
 * comme avant. MORTEX_NO_NATIVE_CLONE=1 force `cp` ; MORTEX_CLONE_BIN désigne un autre exécutable
 * (développement, tests).
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, rm, stat, statfs, writeFile } from "node:fs/promises";
import * as path from "node:path";

/** tous les instantanés des dernières 24 h, puis le plus récent de chaque jour sur 14 jours */
export const KEEP_ALL_MS = 24 * 3600 * 1000;
export const KEEP_DAYS = 14;

/** signature de APFS dans statfs (f_type) */
const APFS_TYPE = 0x1a;

export interface ISnapshotConfigFile {
  /** chemin d'origine */
  path: string;
  /** nom dans config/ */
  stored: string;
}

export interface ISnapshot {
  id: string;
  created: number;
  reason: "deploy" | "manual" | "restore";
  gameId: string;
  profileId: string;
  profileName: string;
  /** chemins relatifs à Data des fichiers déployés par mORTEX au moment de l'instantané */
  managed: string[];
  config: ISnapshotConfigFile[];
  /** état des mods (IMod par id) et de leur activation dans le profil */
  mods: Record<string, unknown>;
  modState: Record<string, { enabled: boolean }>;
  modCount: number;
  enabledCount: number;
}

export interface ISnapshotInput extends Omit<
  ISnapshot,
  "id" | "created" | "config" | "modCount" | "enabledCount"
> {
  dataPath: string;
  stagingPath: string;
  configFiles: string[];
  now?: number;
}

export interface IRestoreTargets {
  dataPath: string;
  stagingPath: string;
}

const cp = (args: string[]) =>
  new Promise<void>((resolve, reject) =>
    execFile("/bin/cp", args, { maxBuffer: 16 * 1024 * 1024 }, (err, _out, stderr) =>
      err ? reject(new Error(`cp ${args[0]}: ${stderr || err.message}`)) : resolve(),
    ),
  );

/** clone un fichier, ou le copie s'il est sur un autre volume (INI hors de la bouteille) */
const cloneFile = (src: string, dst: string) =>
  cp(["-cp", src, dst]).catch(() => cp(["-p", src, dst]));

/** dossier d'un mod en cours d'installation : il disparaît (renommé) dès que le mod est prêt */
const INSTALLING_SUFFIX = ".installing";

/** la méthode du dernier clonage, pour le journal : `native` (clonefile) ou `cp` */
let lastCloneMethod: "native" | "cp" = "cp";
export const cloneMethod = () => lastCloneMethod;

/** l'exécutable `mortex-clone` embarqué (Resources/mortex-clone), ou celui que désigne l'environnement */
export function nativeClonePath(): string | undefined {
  if (process.env.MORTEX_NO_NATIVE_CLONE === "1") return undefined;
  const candidates = [
    process.env.MORTEX_CLONE_BIN,
    process.resourcesPath ? path.join(process.resourcesPath, "mortex-clone") : undefined,
  ];
  return candidates.find((file): file is string => file !== undefined && existsSync(file));
}

/**
 * clone le contenu de `src` dans `dst` avec `mortex-clone`. Faux si l'exécutable manque ou échoue
 * (autre volume, entrée déjà présente…) : l'appelant retombe sur `cp -cRp`, qui fusionne avec ce
 * qui a pu être cloné.
 */
function cloneNatively(src: string, dst: string, skipSuffix?: string): Promise<boolean> {
  const bin = nativeClonePath();
  if (bin === undefined) return Promise.resolve(false);
  const args = [...(skipSuffix === undefined ? [] : ["--skip-suffix", skipSuffix]), src, dst];
  return new Promise((resolve) =>
    execFile(bin, args, { maxBuffer: 16 * 1024 * 1024 }, (err) => resolve(!err)),
  );
}

/**
 * clone le contenu de `src` dans `dst` (créé au besoin). Avec `skipSuffix`, les entrées dont le nom
 * s'y termine sont laissées de côté, et chaque entrée est copiée à part : une entrée retirée entre
 * la lecture du dossier et sa copie (un mod qui finit de s'installer pendant une collection) est
 * ignorée au lieu de faire échouer tout l'instantané.
 */
async function cloneContents(src: string, dst: string, skipSuffix?: string): Promise<void> {
  await mkdir(dst, { recursive: true });
  const skip = skipSuffix === undefined ? undefined : (name: string) => name.endsWith(skipSuffix);
  const entries = (await readdir(src).catch(() => [] as string[])).filter(
    (name) => skip === undefined || !skip(name),
  );
  if (entries.length === 0) return;
  if (await cloneNatively(src, dst, skipSuffix)) {
    lastCloneMethod = "native";
    return;
  }
  lastCloneMethod = "cp";
  if (skip === undefined) {
    // « src/. » copie le contenu sans recréer le dossier lui-même
    await cp(["-cRp", `${src}/.`, dst]);
    return;
  }
  const CHUNK = 200;
  for (let from = 0; from < entries.length; from += CHUNK) {
    const chunk = entries.slice(from, from + CHUNK).map((name) => path.join(src, name));
    await cp(["-cRp", ...chunk, dst]).catch(async () => {
      for (const entry of chunk) {
        await cp(["-cRp", entry, dst]).catch(async (err) => {
          if (await exists(entry)) throw err;
        });
      }
    });
  }
}

export async function canClone(paths: string[]): Promise<boolean> {
  try {
    const stats = await Promise.all(paths.map((p) => stat(p)));
    if (new Set(stats.map((s) => s.dev)).size !== 1) return false;
    return (await statfs(paths[0])).type === APFS_TYPE;
  } catch {
    return false;
  }
}

const exists = (p: string) =>
  stat(p).then(
    () => true,
    () => false,
  );

function snapshotId(now: number): string {
  return new Date(now).toISOString().replace(/[:.]/g, "-");
}

/** Clone un dossier (un mod gardé par un instantané) vers un dossier qui n'existe pas encore. */
export async function cloneFolder(src: string, dst: string): Promise<void> {
  if (await exists(dst)) throw new Error(`${dst} existe déjà`);
  await cloneContents(src, dst);
}

export async function createSnapshot(root: string, input: ISnapshotInput): Promise<ISnapshot> {
  const created = input.now ?? Date.now();
  const id = snapshotId(created);
  const dir = path.join(root, id);
  const partial = `${dir}.partial`;
  await rm(partial, { recursive: true, force: true });
  await mkdir(path.join(partial, "config"), { recursive: true });

  await cloneContents(input.dataPath, path.join(partial, "Data"));
  await cloneContents(input.stagingPath, path.join(partial, "staging"), INSTALLING_SUFFIX);
  const config: ISnapshotConfigFile[] = [];
  for (const [idx, file] of input.configFiles.entries()) {
    if (!(await exists(file))) continue;
    const stored = `${idx}-${path.basename(file)}`;
    await cloneFile(file, path.join(partial, "config", stored));
    config.push({ path: file, stored });
  }

  const enabledCount = Object.values(input.modState).filter((state) => state.enabled).length;
  const snapshot: ISnapshot = {
    id,
    created,
    reason: input.reason,
    gameId: input.gameId,
    profileId: input.profileId,
    profileName: input.profileName,
    managed: input.managed,
    config,
    mods: input.mods,
    modState: input.modState,
    modCount: Object.keys(input.mods).length,
    enabledCount,
  };
  await writeFile(path.join(partial, "snapshot.json"), JSON.stringify(snapshot));
  // n'apparaît dans la liste qu'une fois complet
  await rename(partial, dir);
  return snapshot;
}

export async function listSnapshots(root: string): Promise<ISnapshot[]> {
  const entries = await readdir(root).catch(() => [] as string[]);
  const snapshots = await Promise.all(
    entries
      .filter((entry) => !entry.startsWith(".") && !entry.endsWith(".partial"))
      .map((entry) =>
        readFile(path.join(root, entry, "snapshot.json"), "utf8")
          .then((text) => JSON.parse(text) as ISnapshot)
          .catch(() => undefined),
      ),
  );
  return snapshots
    .filter((snapshot): snapshot is ISnapshot => snapshot !== undefined)
    .sort((lhs, rhs) => rhs.created - lhs.created);
}

/** jour civil local, pour garder un instantané par jour */
const dayOf = (time: number) => new Date(time).toDateString();

export function snapshotsToPrune(snapshots: ISnapshot[], now: number): ISnapshot[] {
  const keptDays = new Set<string>();
  const oldest = now - KEEP_DAYS * 24 * 3600 * 1000;
  // du plus récent au plus ancien : le premier vu d'un jour est le plus récent de ce jour
  return [...snapshots]
    .sort((lhs, rhs) => rhs.created - lhs.created)
    .filter((snapshot) => {
      if (now - snapshot.created < KEEP_ALL_MS) return false;
      if (snapshot.created < oldest) return true;
      const day = dayOf(snapshot.created);
      if (keptDays.has(day)) return true;
      keptDays.add(day);
      return false;
    });
}

export async function deleteSnapshot(root: string, id: string): Promise<void> {
  // renommé d'abord : il disparaît de la liste tout de suite, l'effacement peut prendre du temps
  const trash = path.join(root, ".trash", `${id}-${Date.now()}`);
  await mkdir(path.dirname(trash), { recursive: true });
  await rename(path.join(root, id), trash);
  await rm(trash, { recursive: true, force: true });
}

/** remplace le contenu de `target` par celui de `source`, l'ancien partant dans `trash` */
async function replaceContents(source: string, target: string, trash: string): Promise<void> {
  await mkdir(trash, { recursive: true });
  for (const entry of await readdir(target).catch(() => [] as string[])) {
    await rename(path.join(target, entry), path.join(trash, entry));
  }
  await cloneContents(source, target);
}

/**
 * Remet les fichiers de l'instantané. À appeler après une purge : Data ne contient alors plus
 * que des fichiers non déployés par mORTEX.
 */
export async function restoreFiles(
  root: string,
  snapshot: ISnapshot,
  targets: IRestoreTargets,
): Promise<void> {
  const dir = path.join(root, snapshot.id);
  const trash = path.join(root, ".trash", `restore-${Date.now()}`);

  await replaceContents(
    path.join(dir, "staging"),
    targets.stagingPath,
    path.join(trash, "staging"),
  );
  await replaceContents(path.join(dir, "Data"), targets.dataPath, path.join(trash, "Data"));
  // les fichiers déployés à l'époque : le déploiement qui suit les recrée en liens
  await Promise.all(
    snapshot.managed.map((relPath) => rm(path.join(targets.dataPath, relPath), { force: true })),
  );
  for (const file of snapshot.config) {
    await mkdir(path.dirname(file.path), { recursive: true });
    await rm(file.path, { force: true });
    await cloneFile(path.join(dir, "config", file.stored), file.path);
  }
  await rm(trash, { recursive: true, force: true });
}
