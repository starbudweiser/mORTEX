/**
 * mORTEX : ce qu'une sauvegarde de Skyrim Special Edition utilise, lu sans jamais l'écrire.
 *
 * On prend les plugins (normaux et light) et, dans la table de données globales n° 1001
 * (Papyrus), la liste des scripts et le nombre d'instances de chacun. Le format est celui
 * documenté sur UESP (« Skyrim Mod:Save File Format ») ; les index de chaînes de Papyrus y sont
 * sur 32 bits et les identifiants d'instance sur 64 bits. Toute incohérence fait rendre
 * undefined : une sauvegarde mal lue ne doit jamais produire d'alerte.
 */
import { inflateSync } from "node:zlib";

import { lz4Block } from "@/extensions/ini_editor/bsaRead";

export interface ISaveContents {
  plugins: string[];
  lightPlugins: string[];
  /** nom du script (casse du jeu) → nombre d'instances dans la sauvegarde */
  scripts: Record<string, number>;
}

class Cursor {
  buf: Buffer;
  at: number;
  constructor(buf: Buffer, at = 0) {
    this.buf = buf;
    this.at = at;
  }
  need(n: number) {
    if (n < 0 || this.at + n > this.buf.length) throw new Error("fin de fichier inattendue");
  }
  u8() {
    this.need(1);
    return this.buf[this.at++]!;
  }
  u16() {
    this.need(2);
    const v = this.buf.readUInt16LE(this.at);
    this.at += 2;
    return v;
  }
  u32() {
    this.need(4);
    const v = this.buf.readUInt32LE(this.at);
    this.at += 4;
    return v;
  }
  skip(n: number) {
    this.need(n);
    this.at += n;
  }
  wstring() {
    const n = this.u16();
    this.need(n);
    const s = this.buf.toString("latin1", this.at, this.at + n);
    this.at += n;
    return s;
  }
}

const MAGIC = "TESV_SAVEGAME";
/** au-delà, la sauvegarde est sûrement mal lue */
const MAX_COUNT = 5_000_000;

function count(c: Cursor): number {
  const n = c.u32();
  if (n > MAX_COUNT) throw new Error("compte invraisemblable");
  return n;
}

/** Le corps décompressé, ou le reste du fichier pour une sauvegarde non compressée. */
function body(file: Buffer): { cursor: Cursor } {
  const c = new Cursor(file, MAGIC.length);
  c.u32(); // taille de l'en-tête
  const version = c.u32();
  if (version < 12) throw new Error("sauvegarde de Skyrim d'origine : non gérée");
  c.u32(); // numéro
  c.wstring(); // personnage
  c.u32(); // niveau
  c.wstring(); // lieu
  c.wstring(); // temps de jeu
  c.wstring(); // race
  c.skip(2 + 4 + 4 + 8); // sexe, expérience, date
  const width = c.u32();
  const height = c.u32();
  const compression = c.u16();
  c.skip(width * height * 4);
  if (compression === 0) return { cursor: new Cursor(file, c.at) };
  const uncompressed = c.u32();
  const compressed = c.u32();
  c.need(compressed);
  const src = file.subarray(c.at, c.at + compressed);
  if (compression === 1) {
    return { cursor: new Cursor(inflateSync(src, { maxOutputLength: uncompressed })) };
  }
  if (compression === 2) {
    const out = Buffer.alloc(uncompressed);
    const end = lz4Block(src, out, 0);
    return { cursor: new Cursor(out.subarray(0, end)) };
  }
  throw new Error(`compression inconnue : ${compression}`);
}

function globalData(c: Cursor, n: number, keep?: number): Buffer | undefined {
  let found: Buffer | undefined;
  for (let i = 0; i < n; i++) {
    const type = c.u32();
    const length = c.u32();
    c.need(length);
    if (type === keep) found = c.buf.subarray(c.at, c.at + length);
    c.at += length;
  }
  return found;
}

function papyrus(data: Buffer): Record<string, number> {
  const c = new Cursor(data);
  c.u16(); // version de l'en-tête Papyrus
  const stringCount = count(c);
  const strings: string[] = new Array(stringCount);
  for (let i = 0; i < stringCount; i++) strings[i] = c.wstring();
  const name = () => {
    const s = strings[c.u32()];
    if (s === undefined) throw new Error("index de chaîne hors table");
    return s;
  };

  const scripts: Record<string, number> = {};
  const scriptCount = count(c);
  for (let i = 0; i < scriptCount; i++) {
    const script = name();
    name(); // type parent
    const members = count(c);
    for (let m = 0; m < members; m++) {
      name();
      name();
    }
    scripts[script] = 0;
  }

  const instances = count(c);
  for (let i = 0; i < instances; i++) {
    c.skip(8); // identifiant
    const script = name();
    c.skip(2 + 2 + 3 + 1); // bits, inconnu, RefID, constante
    scripts[script] = (scripts[script] ?? 0) + 1;
  }
  return scripts;
}

/** Ce que la sauvegarde utilise ; undefined si ce n'est pas une sauvegarde SE lisible. */
export function readSaveContents(file: Buffer): ISaveContents | undefined {
  try {
    if (file.toString("latin1", 0, MAGIC.length) !== MAGIC) return undefined;
    const { cursor: c } = body(file);
    const formVersion = c.u8();
    const pluginInfoSize = c.u32();
    const pluginStart = c.at;
    const plugins: string[] = [];
    const regular = c.u8();
    for (let i = 0; i < regular; i++) plugins.push(c.wstring());
    const lightPlugins: string[] = [];
    if (formVersion >= 78) {
      const light = c.u16();
      for (let i = 0; i < light; i++) lightPlugins.push(c.wstring());
    }
    if (c.at !== pluginStart + pluginInfoSize) throw new Error("liste de plugins incohérente");

    // table des emplacements : 10 valeurs utiles puis 15 réservées
    const table = Array.from({ length: 10 }, () => c.u32());
    c.skip(15 * 4);
    const [, , , , , , table1, table2, table3, changeForms] = table as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    globalData(c, table1);
    globalData(c, table2);
    for (let i = 0; i < changeForms; i++) {
      c.skip(3 + 4); // RefID, drapeaux
      const type = c.u8();
      c.skip(1); // version
      const width = type >> 6;
      const len = () => (width === 0 ? c.u8() : width === 1 ? c.u16() : c.u32());
      const length = len();
      len(); // taille décompressée
      c.skip(length);
    }
    // le compte de la troisième table est connu pour être trop petit d'une unité
    const data = globalData(c, table3 + 1, 1001);
    if (data === undefined) throw new Error("pas de données Papyrus");
    return { plugins, lightPlugins, scripts: papyrus(data) };
  } catch {
    return undefined;
  }
}
