/**
 * mORTEX : les fichiers que le jeu voit, et qui les fournit. Pour chaque chemin sous Data :
 * le fichier libre (déployé par un mod, ou posé dans le dossier du jeu), les autres mods qui
 * l'ont aussi (ils perdent le conflit), puis chaque archive BSA chargée qui le contient, de la
 * dernière chargée à la première. Règles du jeu : un fichier libre passe avant toute archive,
 * et entre archives la dernière chargée gagne.
 *
 * Seul l'index des BSA est lu (`listBsaEntries`), jamais leur contenu. Rien n'est écrit.
 */
import { readdir, readFile } from "node:fs/promises";
import * as path from "node:path";

import { listBsaEntries } from "@/extensions/ini_editor/bsaRead";

export type SourceKind = "loose" | "bsa";

export interface IFileSource {
  kind: SourceKind;
  /** id du mod, absent pour un fichier du dossier du jeu */
  modId?: string;
  /** archive (nom de fichier) pour une source « bsa » */
  archive?: string;
  /** taille stockée, pour une source « bsa » */
  size?: number;
}

export interface IFileEntry {
  /** chemin sous Data, « / » comme séparateur, casse d'origine quand elle est connue */
  path: string;
  /** même chemin en minuscules */
  key: string;
  /** la source gagnante d'abord */
  sources: IFileSource[];
}

export interface IDirNode {
  key: string;
  name: string;
  /** fichiers sous ce dossier, sous-dossiers compris */
  total: number;
  dirs: string[];
  files: IFileEntry[];
}

export interface IFileIndex {
  files: IFileEntry[];
  dirs: Map<string, IDirNode>;
  conflicts: number;
  archives: string[];
}

export interface IIndexInput {
  dataPath: string;
  /** fichier déployé (chemin absolu en minuscules) → mod gagnant */
  deployed: Map<string, string>;
  /** fichier (chemin sous Data, minuscules, « / ») → mods qui l'ont, d'après les conflits */
  looseOwners: Map<string, Set<string>>;
  /** archives chargées, dans l'ordre de chargement */
  archives: string[];
  /** archive (minuscules) → mod qui la fournit */
  archiveOwner: Map<string, string>;
}

const norm = (p: string) => p.replace(/\\/g, "/");

/** un chemin d'archive vient du mod : ni « .. », ni racine, ni lecteur */
export const isSafeRel = (rel: string) =>
  rel
    .split("/")
    .every((part) => part !== "" && part !== "." && part !== ".." && !part.includes(":"));

/** tous les fichiers sous `dir`, chemins relatifs avec « / » */
async function walk(dir: string, rel = "", out: string[] = []): Promise<string[]> {
  const entries = await readdir(path.join(dir, rel), { withFileTypes: true }).catch(() => []);
  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    const child = rel === "" ? e.name : `${rel}/${e.name}`;
    if (e.isDirectory()) await walk(dir, child, out);
    else out.push(child);
  }
  return out;
}

export async function buildFileIndex(input: IIndexInput): Promise<IFileIndex> {
  const byKey = new Map<string, IFileEntry>();
  const entry = (rel: string) => {
    const key = rel.toLowerCase();
    let e = byKey.get(key);
    if (e === undefined) {
      e = { path: rel, key, sources: [] };
      byKey.set(key, e);
    }
    return e;
  };

  // fichiers libres de Data : le gagnant, puis les mods qui perdent le conflit
  const dataLower = input.dataPath.toLowerCase();
  const isArchiveAtRoot = (rel: string) => !rel.includes("/") && /\.(bsa|ba2)$/i.test(rel);
  for (const rel of await walk(input.dataPath)) {
    if (isArchiveAtRoot(rel)) continue;
    const e = entry(rel);
    const winner = input.deployed.get(`${dataLower}/${rel.toLowerCase()}`);
    e.sources.push({ kind: "loose", modId: winner });
    for (const other of input.looseOwners.get(e.key) ?? []) {
      if (other !== winner) e.sources.push({ kind: "loose", modId: other });
    }
  }

  // archives : la dernière chargée gagne, donc on les parcourt de la fin vers le début
  const loaded: string[] = [];
  for (const archive of [...input.archives].reverse()) {
    const list = await listBsaEntries(path.join(input.dataPath, archive)).catch(() => undefined);
    if (list === undefined) continue;
    loaded.unshift(archive);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const modId = input.archiveOwner.get(archive.toLowerCase());
    for (const { name, size } of list) {
      if (!isSafeRel(norm(name))) continue;
      entry(norm(name)).sources.push({ kind: "bsa", modId, archive, size });
    }
  }

  const files = [...byKey.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const dirs = new Map<string, IDirNode>();
  const dirOf = (key: string, name: string) => {
    let d = dirs.get(key);
    if (d === undefined) {
      d = { key, name, total: 0, dirs: [], files: [] };
      dirs.set(key, d);
    }
    return d;
  };
  const root = dirOf("", "Data");
  let conflicts = 0;
  for (const f of files) {
    if (f.sources.length > 1) conflicts++;
    const parts = f.path.split("/");
    root.total++;
    let parent = root;
    let key = "";
    for (let i = 0; i < parts.length - 1; i++) {
      key = key === "" ? parts[i].toLowerCase() : `${key}/${parts[i].toLowerCase()}`;
      const known = dirs.has(key);
      const d = dirOf(key, parts[i]);
      if (!known) parent.dirs.push(key);
      d.total++;
      parent = d;
    }
    parent.files.push(f);
  }
  for (const d of dirs.values()) {
    d.dirs.sort((a, b) => dirs.get(a)!.name.localeCompare(dirs.get(b)!.name));
  }
  return { files, dirs, conflicts, archives: loaded };
}

// ---- ordre des archives

/** valeurs d'une clé dans les sections [Archive] d'un INI, par ordre d'apparition */
export function iniArchiveValues(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  let section = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const sec = /^\[(.+)\]$/.exec(line);
    if (sec !== null) {
      section = sec[1].toLowerCase();
      continue;
    }
    if (section !== "archive") continue;
    const kv = /^([^=;#]+?)\s*=\s*(.*)$/.exec(line);
    if (kv !== null) out[kv[1].toLowerCase()] = kv[2];
  }
  return out;
}

const splitList = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "");

/**
 * Archives chargées, dans l'ordre : celles des INI (sResourceArchiveList puis List2, la valeur du
 * dernier INI qui la donne l'emporte), puis pour chaque plugin actif, dans l'ordre de chargement,
 * `<plugin>.bsa` et `<plugin> - Textures.bsa` s'ils existent.
 */
export async function loadedArchives(
  dataPath: string,
  iniPaths: string[],
  plugins: string[],
): Promise<string[]> {
  const values: Record<string, string> = {};
  for (const ini of iniPaths) {
    Object.assign(values, iniArchiveValues(await readFile(ini, "latin1").catch(() => "")));
  }
  const present = new Map<string, string>();
  for (const name of await readdir(dataPath).catch(() => [] as string[])) {
    if (/\.bsa$/i.test(name)) present.set(name.toLowerCase(), name);
  }
  const out: string[] = [];
  const add = (name: string) => {
    const real = present.get(name.toLowerCase());
    if (real !== undefined && !out.includes(real)) out.push(real);
  };
  for (const name of [
    ...splitList(values.sresourcearchivelist),
    ...splitList(values.sresourcearchivelist2),
  ]) {
    add(name);
  }
  for (const plugin of plugins) {
    const base = plugin.replace(/\.(esm|esp|esl)$/i, "");
    add(`${base}.bsa`);
    add(`${base} - Textures.bsa`);
  }
  return out;
}

/** plugins actifs dans l'ordre : implicites (maîtres du jeu, Skyrim.ccc), puis plugins.txt */
export async function activePlugins(
  pluginsTxt: string,
  implicit: string[],
  cccFile?: string,
): Promise<string[]> {
  const out: string[] = [...implicit];
  const ccc = cccFile !== undefined ? await readFile(cccFile, "latin1").catch(() => "") : "";
  for (const line of ccc.split(/\r?\n/)) if (line.trim() !== "") out.push(line.trim());
  const txt = await readFile(pluginsTxt, "latin1").catch(() => "");
  for (const line of txt.split(/\r?\n/)) {
    const m = /^\*(.+)$/.exec(line.trim());
    if (m !== null) out.push(m[1].trim());
  }
  const seen = new Set<string>();
  return out.filter((p) => {
    const k = p.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ---- recherche

export type FileFilter = "all" | "loose" | "bsa" | "conflict";

export function matchesFilter(f: IFileEntry, filter: FileFilter): boolean {
  switch (filter) {
    case "loose":
      return f.sources[0]?.kind === "loose";
    case "bsa":
      return f.sources[0]?.kind === "bsa";
    case "conflict":
      return f.sources.length > 1;
    default:
      return true;
  }
}

/** fichiers dont le chemin contient `query` (insensible à la casse), au plus `limit` */
export function searchFiles(
  index: IFileIndex,
  query: string,
  filter: FileFilter,
  limit = 500,
): { hits: IFileEntry[]; total: number } {
  const q = norm(query.trim().toLowerCase());
  const hits: IFileEntry[] = [];
  let total = 0;
  for (const f of index.files) {
    if (!f.key.includes(q) || !matchesFilter(f, filter)) continue;
    total++;
    if (hits.length < limit) hits.push(f);
  }
  // les noms qui commencent par la recherche d'abord
  const base = (f: IFileEntry) => f.key.slice(f.key.lastIndexOf("/") + 1);
  hits.sort((a, b) => Number(!base(a).startsWith(q)) - Number(!base(b).startsWith(q)));
  return { hits, total };
}
