/**
 * Comparaison « à la xEdit » d'après le schéma généré depuis ses définitions de Skyrim SE
 * (scripts/xedit-schema.mjs, tes5Schema.generated.ts) : chaque champ est lu selon son type,
 * les nombres à virgule sont arrondis comme xEdit les compare (6 décimales, angles en degrés
 * à 4 décimales), les octets ignorés par xEdit ne comptent pas, les tableaux triés sont
 * comparés sans leur ordre.
 *
 * Prudence : un champ que le schéma ne décrit pas (« raw ») ou des données qui ne tombent pas
 * juste se comparent octet pour octet. On ne déclare jamais identiques deux valeurs qu'on n'a
 * pas su lire.
 */
import type { ISubrecord } from "./esp";
import { type IStringSource, lstringText } from "./strings";
import { TES5_SCHEMA } from "./tes5Schema.generated";

export type Priority = "ignore" | "benign" | "benignIfAdded" | "ignoreEmpty" | "override";

export type ValueDef =
  | { t: "int"; n: number; p?: Priority }
  | { t: "float" | "double"; d: number; scale: number; angle?: boolean; p?: Priority }
  | { t: "fid"; p?: Priority }
  | { t: "str"; p?: Priority }
  | { t: "lstr"; p?: Priority }
  | { t: "bytes"; n: number; p?: Priority }
  | { t: "empty"; p?: Priority }
  | { t: "raw"; p?: Priority }
  | { t: "struct"; m: ValueDef[]; p?: Priority }
  | { t: "array"; e: ValueDef; c: number; sorted?: boolean; p?: Priority };

export type MemberDef =
  | { sig: string; v: ValueDef; p?: Priority }
  | { g: MemberDef[]; union?: boolean }
  | { r: MemberDef | null; sorted?: boolean };

export interface ISchema {
  source: string;
  records: Record<string, MemberDef[]>;
  /** Fonctions de condition : types de leurs trois paramètres (wbCTDAFunctions). */
  ctda?: Record<string, string[]>;
}

/** Ce que le schéma dit d'une signature dans un type d'enregistrement. */
export interface ISubInfo {
  v: ValueDef;
  p?: Priority;
  /** signature qui ouvre l'élément d'une liste triée (wbRArrayS) dont ce champ fait partie */
  sortedUnit?: string;
  /** signatures qui composent cet élément de liste triée */
  unitSigs?: Set<string>;
}

const index = new Map<string, Map<string, ISubInfo | null>>();

function sameDef(a: ValueDef, b: ValueDef): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function sigsOf(m: MemberDef | null, out: Set<string>): Set<string> {
  if (!m) return out;
  if ("sig" in m) out.add(m.sig);
  else if ("g" in m) m.g.forEach((x) => sigsOf(x, out));
  else sigsOf(m.r, out);
  return out;
}

function firstSig(m: MemberDef | null): string | undefined {
  if (!m) return undefined;
  if ("sig" in m) return m.sig;
  if ("g" in m) return m.g.length > 0 ? firstSig(m.g[0]) : undefined;
  return firstSig(m.r);
}

/** Index d'un type : signature → définition (null quand elle est ambiguë). */
export function recordIndex(
  type: string,
  schema: ISchema = TES5_SCHEMA,
): Map<string, ISubInfo | null> | undefined {
  const cached = index.get(type);
  if (cached !== undefined) return cached;
  const members = schema.records[type];
  if (members === undefined) return undefined;
  const map = new Map<string, ISubInfo | null>();
  const visit = (m: MemberDef | null, unit?: { first: string; sigs: Set<string> }) => {
    if (!m) return;
    if ("sig" in m) {
      const info: ISubInfo = {
        v: m.v,
        p: m.p,
        ...(unit ? { sortedUnit: unit.first, unitSigs: unit.sigs } : {}),
      };
      const prev = map.get(m.sig);
      if (prev === undefined) map.set(m.sig, info);
      else if (
        prev !== null &&
        !(sameDef(prev.v, m.v) && prev.p === m.p && prev.sortedUnit === info.sortedUnit)
      )
        map.set(m.sig, null);
      return;
    }
    if ("g" in m) {
      m.g.forEach((x) => visit(x, unit));
      return;
    }
    if (m.sorted && unit === undefined) {
      const first = firstSig(m.r);
      if (first !== undefined) {
        visit(m.r, { first, sigs: sigsOf(m.r, new Set()) });
        return;
      }
    }
    visit(m.r, unit);
  };
  members.forEach((m) => visit(m));
  index.set(type, map);
  return map;
}

const orders = new Map<string, Map<string, number> | null>();

/**
 * Rang de chaque signature parmi les membres d'un type (ordre de la définition de xEdit), qui
 * range un champ à sa place quel que soit son ordre dans le fichier. Une signature qui
 * appartient à deux membres vaut -1 : un enregistrement qui la contient garde l'ordre du fichier.
 */
export function memberOrder(
  type: string,
  schema: ISchema = TES5_SCHEMA,
): Map<string, number> | null {
  const cached = orders.get(type);
  if (cached !== undefined) return cached;
  const members = schema.records[type];
  const rank: Map<string, number> | null = members === undefined ? null : new Map();
  members?.forEach((m, i) => {
    for (const sig of sigsOf(m, new Set())) {
      const prev = rank?.get(sig);
      rank?.set(sig, prev !== undefined && prev !== i ? -1 : i);
    }
  });
  orders.set(type, rank);
  return rank;
}

// ---------------------------------------------------------------- lecture d'une valeur

class Mismatch extends Error {}

const MAX_SINGLE = 3.4028234663852886e38;

/** Clé de comparaison d'un nombre à virgule, comme TwbFloatDef.ToSortKey de xEdit. */
export function floatKey(raw: number, def: { d: number; scale: number; angle?: boolean }): string {
  if (Number.isNaN(raw)) return "nan";
  if (raw === Infinity) return "+inf";
  if (raw === -Infinity) return "-inf";
  if (raw === MAX_SINGLE) return "+max";
  if (raw === -MAX_SINGLE) return "-max";
  // nuls et dénormalisés valent 0
  if (Math.abs(raw) < 1.1754943508222875e-38) return "+0";
  let v = raw;
  if (def.angle) {
    // wbNormalizeRadians de xEdit 4.1.5 : ramené dans [0, 2π[
    const TWO_PI = 2 * Math.PI;
    const turns = Math.abs(v / TWO_PI);
    if (turns > 100) {
      v -= Math.sign(v) * TWO_PI * Math.trunc(turns - 100);
      if (Math.abs(v / TWO_PI) > 101) return "nan";
    }
    while (v < 0) v += TWO_PI;
    while (v > TWO_PI) v -= TWO_PI;
    if (Math.abs(v) < 1e-6 || Math.abs(v - TWO_PI) < 1e-6) v = 0;
  }
  v *= def.scale;
  const fixed = Math.abs(v).toFixed(def.d);
  const rounded = Number(fixed);
  return `${v < 0 && rounded !== 0 ? "-" : "+"}${fixed}`;
}

/** Taille fixe d'une valeur, ou undefined si elle dépend des données. */
function fixedSize(def: ValueDef): number | undefined {
  switch (def.t) {
    case "int":
      return def.n;
    case "float":
    case "fid":
      return 4;
    case "double":
      return 8;
    case "bytes":
      return def.n > 0 ? def.n : undefined;
    case "empty":
      return 0;
    case "struct": {
      let total = 0;
      for (const m of def.m) {
        const n = fixedSize(m);
        if (n === undefined) return undefined;
        total += n;
      }
      return total;
    }
    case "array": {
      const n = fixedSize(def.e);
      return def.c > 0 && n !== undefined ? def.c * n : undefined;
    }
    default:
      return undefined;
  }
}

/** Traduit un FormID d'une autre numérotation dans celle du plugin (undefined : impossible). */
export type FormIdMap = (formId: number) => number | undefined;

interface IReadCtx {
  strings?: IStringSource;
  fidMap?: FormIdMap;
}

function fidKey(value: number, ctx: { fidMap?: FormIdMap }): string {
  if (ctx.fidMap === undefined || value === 0) return `r${value.toString(16)}`;
  const mapped = ctx.fidMap(value);
  // un FormID sans équivalent dans le plugin ne peut égaler aucune de ses valeurs
  return mapped === undefined ? `r?${value.toString(16)}` : `r${mapped.toString(16)}`;
}

/**
 * Lit une valeur et pousse sa clé. `tail` : rien ne suit cette valeur dans le sous-enregistrement
 * (seule une valeur en fin de données peut s'étendre « jusqu'au bout »).
 */
function read(
  def: ValueDef,
  buf: Buffer,
  at: number,
  end: number,
  ctx: IReadCtx,
  out: string[],
  tail = true,
): number {
  const keep = def.p !== "ignore";
  switch (def.t) {
    case "int": {
      if (at + def.n > end) throw new Mismatch();
      if (keep) out.push(`i${buf.subarray(at, at + def.n).toString("hex")}`);
      return at + def.n;
    }
    case "float": {
      if (at + 4 > end) throw new Mismatch();
      if (keep) out.push(`f${floatKey(buf.readFloatLE(at), def)}`);
      return at + 4;
    }
    case "double": {
      if (at + 8 > end) throw new Mismatch();
      if (keep) out.push(`f${floatKey(buf.readDoubleLE(at), def)}`);
      return at + 8;
    }
    case "fid": {
      if (at + 4 > end) throw new Mismatch();
      if (keep) out.push(fidKey(buf.readUInt32LE(at), ctx));
      return at + 4;
    }
    case "str": {
      const zero = buf.indexOf(0, at);
      const stop = zero < 0 || zero >= end ? end : zero;
      if (keep) out.push(`s${buf.toString("latin1", at, stop).toUpperCase()}`);
      return zero < 0 || zero >= end ? end : zero + 1;
    }
    case "lstr": {
      if (!tail) throw new Mismatch();
      const data = buf.subarray(at, end);
      const text = ctx.strings !== undefined ? lstringText(ctx.strings, data) : undefined;
      if (keep)
        out.push(text !== undefined ? `t${text.toUpperCase()}` : `x${data.toString("hex")}`);
      return end;
    }
    case "bytes": {
      if (def.n === 0 && !tail) throw new Mismatch();
      const stop = def.n > 0 ? at + def.n : end;
      if (stop > end) throw new Mismatch();
      if (keep) out.push(`x${buf.subarray(at, stop).toString("hex")}`);
      return stop;
    }
    case "empty":
      return at;
    case "raw": {
      if (!tail) throw new Mismatch();
      if (keep) out.push(`x${buf.subarray(at, end).toString("hex")}`);
      return end;
    }
    case "struct": {
      let o = at;
      for (const [k, m] of def.m.entries()) {
        // une structure plus courte que sa définition : xEdit lit les champs manquants à
        // leur valeur par défaut (zéro) quand leur taille est fixe, sinon ils sont absents
        if (o >= end) {
          const size = fixedSize(m);
          if (size !== undefined) read(m, Buffer.alloc(size), 0, size, ctx, out, true);
          else if (m.p !== "ignore") out.push("∅");
          continue;
        }
        o = read(m, buf, o, end, ctx, out, tail && k === def.m.length - 1);
      }
      return o;
    }
    case "array": {
      if (def.c === 0 && !tail) throw new Mismatch();
      let o = at;
      let count = -1;
      if (def.c > 0) count = def.c;
      else if (def.c === -1 || def.c === -2 || def.c === -4) {
        const size = def.c === -1 ? 4 : def.c === -2 ? 2 : 1;
        if (o + size > end) throw new Mismatch();
        count =
          size === 4 ? buf.readUInt32LE(o) : size === 2 ? buf.readUInt16LE(o) : buf.readUInt8(o);
        o += size;
      }
      const items: string[] = [];
      for (let k = 0; count < 0 ? o < end : k < count; k++) {
        const one: string[] = [];
        // un élément « jusqu'au bout » n'a de sens que s'il est seul et en fin de données
        const next = read(def.e, buf, o, end, ctx, one, tail && count === 1);
        if (next <= o && count < 0) throw new Mismatch(); // élément de taille nulle sans fin
        o = next;
        items.push(one.join(","));
      }
      if (def.sorted) items.sort();
      if (keep) out.push(`[${items.join(";")}]`);
      return o;
    }
  }
}

/**
 * Clé d'un sous-enregistrement selon le schéma ; undefined si le schéma ne sait pas le lire
 * (la comparaison retombe alors sur les octets et les règles d'origine du nettoyeur).
 */
export function subrecordKey(
  info: ISubInfo,
  sub: ISubrecord,
  strings?: IStringSource,
  fidMap?: FormIdMap,
): string | undefined {
  if (info.v.t === "raw") return undefined;
  const out: string[] = [];
  try {
    const stop = read(info.v, sub.data, 0, sub.data.length, { strings, fidMap }, out, true);
    // octets en trop après la définition : comparés tels quels
    if (stop < sub.data.length) out.push(`+${sub.data.subarray(stop).toString("hex")}`);
  } catch (err) {
    if (err instanceof Mismatch) return undefined;
    throw err;
  }
  return `${sub.type}:${out.join("|")}`;
}

// ---------------------------------------------------------------- scripts Papyrus (VMAD)

/**
 * Clé de comparaison d'un VMAD, d'après wbVMAD de xEdit 4.1.5 : version et format d'objet
 * ignorés, scripts triés par nom et propriétés de chaque script triées par nom, nombres à
 * virgule arrondis ; ce qui suit les scripts (fragments de quête, de dialogue…) est comparé
 * tel quel. Undefined si les données ne se lisent pas jusqu'au bout.
 */
export function vmadKey(data: Buffer, fidMap?: FormIdMap, recordType?: string): string | undefined {
  let o = 0;
  const need = (n: number) => {
    if (o + n > data.length) throw new Mismatch();
  };
  const u8 = () => {
    need(1);
    return data[o++];
  };
  const u16 = () => {
    need(2);
    const v = data.readUInt16LE(o);
    o += 2;
    return v;
  };
  const u32 = () => {
    need(4);
    const v = data.readUInt32LE(o);
    o += 4;
    return v;
  };
  const bytes = (n: number) => {
    need(n);
    const v = data.subarray(o, o + n).toString("hex");
    o += n;
    return v;
  };
  // textes à longueur : sans casse, comme xEdit
  const lenString = () => {
    const n = u16();
    need(n);
    const v = data.toString("latin1", o, o + n).toUpperCase();
    o += n;
    return JSON.stringify(v);
  };
  try {
    u16(); // version (ignorée)
    const format = u16(); // format des objets (ignoré, mais il fixe leur disposition)
    const object = () => {
      if (format === 1) {
        need(8);
        const fid = fidKey(data.readUInt32LE(o), { fidMap });
        o += 4;
        const alias = bytes(2);
        o += 2;
        return `o${alias}:${fid}`;
      }
      o += 2; // inutilisé
      const alias = bytes(2);
      need(4);
      const fid = fidKey(data.readUInt32LE(o), { fidMap });
      o += 4;
      return `o${alias}:${fid}`;
    };
    const value = (type: number): string => {
      switch (type) {
        case 0:
          return "";
        case 1:
          return object();
        case 2:
          return `s${lenString()}`;
        case 3:
          return `i${bytes(4)}`;
        case 4:
          need(4);
          o += 4;
          return `f${floatKey(data.readFloatLE(o - 4), { d: 6, scale: 1 })}`;
        case 5:
          return `b${bytes(1)}`;
        case 11:
        case 12:
        case 13:
        case 14:
        case 15: {
          const n = u32();
          const items: string[] = [];
          for (let k = 0; k < n; k++) items.push(value(type - 10));
          return `[${items.join(",")}]`;
        }
        default:
          throw new Mismatch();
      }
    };
    // liste de scripts triée (wbArrayS), chacun avec ses propriétés triées
    const scriptList = (): string => {
      const scripts: string[] = [];
      const count = u16();
      for (let s = 0; s < count; s++) {
        const name = lenString();
        const flags = u8();
        const props: string[] = [];
        const pc = u16();
        for (let k = 0; k < pc; k++) {
          const pname = lenString();
          const type = u8();
          const pflags = u8();
          props.push(`${pname}/${type}/${pflags}=${value(type)}`);
        }
        props.sort();
        scripts.push(`${name}/${flags}{${props.join(";")}}`);
      }
      return scripts.sort().join("|");
    };
    const i8 = () => {
      need(1);
      return data.readInt8(o++);
    };
    const i16 = () => {
      need(2);
      const v = data.readInt16LE(o);
      o += 2;
      return v;
    };
    const i32 = () => {
      need(4);
      const v = data.readInt32LE(o);
      o += 4;
      return v;
    };
    const popcount = (n: number) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);
    // fragments d'un dialogue, d'un paquet ou d'une scène : dans l'ordre (OnBegin, OnEnd…)
    const flaggedFragments = (mask: number): string => {
      const version = i8();
      const flags = u8();
      const file = lenString();
      const list: string[] = [];
      for (let k = popcount(flags & mask); k > 0; k--)
        list.push(`${i8()}:${lenString()}:${lenString()}`);
      return `${version}/${flags}/${file}[${list.join(",")}]`;
    };
    // fragments propres à chaque type d'enregistrement (wbVMADFragmented*), lus comme xEdit
    const fragments = (): string => {
      switch (recordType) {
        case "INFO":
        case "SCEN": {
          const head = flaggedFragments(3);
          if (recordType === "INFO") return head;
          const phases: string[] = [];
          for (let k = u16(); k > 0; k--)
            phases.push(`${u8()}:${u8()}:${i16()}:${i8()}:${i8()}:${lenString()}:${lenString()}`);
          return `${head}{${phases.join(",")}}`; // phases dans leur ordre (wbArray)
        }
        case "PACK":
          return flaggedFragments(7);
        case "PERK": {
          const version = i8();
          const file = lenString();
          const list: string[] = [];
          for (let k = u16(); k > 0; k--)
            list.push(`${u16()}:${i16()}:${i8()}:${lenString()}:${lenString()}`);
          return `${version}/${file}[${list.sort().join(",")}]`;
        }
        case "QUST": {
          const version = i8();
          const count = u16();
          const file = lenString();
          const list: string[] = [];
          for (let k = count; k > 0; k--)
            list.push(`${u16()}:${i16()}:${i32()}:${i8()}:${lenString()}:${lenString()}`);
          const aliases: string[] = [];
          for (let k = u16(); k > 0; k--) {
            const target = object();
            need(4);
            o += 4; // version et format des objets de l'alias (ignorés)
            aliases.push(`${target}{${scriptList()}}`);
          }
          return `${version}/${file}[${list.sort().join(",")}]{${aliases.sort().join(",")}}`;
        }
        default:
          throw new Mismatch();
      }
    };
    const scripts = scriptList();
    if (o === data.length) return scripts;
    // fragments illisibles ou type inconnu : la fin est comparée octet par octet
    const at = o;
    try {
      const rest = fragments();
      if (o === data.length) return `${scripts}#${rest}`;
    } catch (err) {
      if (!(err instanceof Mismatch)) throw err;
    }
    return `${scripts}#x:${data.subarray(at).toString("hex")}`;
  } catch (err) {
    if (err instanceof Mismatch) return undefined;
    throw err;
  }
}

/** Types de paramètre de condition lus comme un FormID (unions « Parameter #1/#2 » de xEdit). */
const CTDA_FID = new Set([
  "ptEquipType",
  "ptObjectReference",
  "ptInventoryObject",
  "ptActor",
  "ptVoiceType",
  "ptIdleForm",
  "ptFormList",
  "ptQuest",
  "ptFaction",
  "ptCell",
  "ptClass",
  "ptRace",
  "ptActorBase",
  "ptGlobal",
  "ptWeather",
  "ptPackage",
  "ptEncounterZone",
  "ptPerk",
  "ptOwner",
  "ptFurniture",
  "ptMagicItem",
  "ptMagicEffect",
  "ptWorldspace",
  "ptReferencableObject",
  "ptRegion",
  "ptKeyword",
  "ptShout",
  "ptLocation",
  "ptRefType",
  "ptAssociationType",
  "ptScene",
  "ptEventData",
  "ptKnowable",
  "ptFactionOpt",
]);
/** Paramètres que xEdit ne compare pas (cpIgnore ou clé de tri nulle). */
const CTDA_IGNORED_P1 = new Set(["ptNone", "ptVariableName", "ptQuestStage", "ptVATSValueParam"]);
const CTDA_IGNORED_P2 = new Set(["ptNone", "ptVariableName"]);
/** Paramètre 2 « VATS Value Param », choisi par la valeur du paramètre 1. */
const VATS_FID = new Set([0, 1, 2, 3, 9, 10]);
const VATS_IGNORED = new Set([4, 7, 8, 11, 12, 13, 14, 16, 17]);

/**
 * Condition (CTDA) lue comme xEdit : octets inutilisés ignorés, valeur comparée en nombre ou en
 * variable globale, paramètres typés selon la fonction (wbCTDAFunctions), référence comparée
 * seulement quand la condition porte sur une référence. Un nom de variable n'est pas comparé
 * ici : xEdit compare son texte, qui suit dans CIS1 ou CIS2.
 */
export function ctdaKey(
  data: Buffer,
  fidMap?: FormIdMap,
  schema: ISchema = TES5_SCHEMA,
): string | undefined {
  if (data.length < 24) return undefined;
  const ctx = { fidMap };
  const u32 = (o: number) => (o + 4 <= data.length ? data.readUInt32LE(o) : 0);
  const type = data[0];
  const fn = data.readUInt16LE(8);
  const desc = schema.ctda?.[String(fn)];
  const param = (o: number, which: 1 | 2): string => {
    if (desc === undefined) return `x${data.subarray(o, o + 4).toString("hex")}`;
    let pt = desc[which - 1];
    if (pt === "ptObjectReference" || pt === "ptActor" || pt === "ptPackage") {
      if (type & 0x02) pt = "ptAlias";
      else if (type & 0x08) pt = "ptPackdata";
    }
    if (which === 1 && CTDA_IGNORED_P1.has(pt)) return "-";
    if (which === 2 && CTDA_IGNORED_P2.has(pt)) return "-";
    if (pt === "ptVATSValueParam") {
      const sel = u32(12);
      if (VATS_IGNORED.has(sel)) return "-";
      return VATS_FID.has(sel) ? fidKey(u32(o), ctx) : `i${u32(o)}`;
    }
    if (pt === "ptFloat") return `f${floatKey(data.readFloatLE(o), { d: 6, scale: 1 })}`;
    if (CTDA_FID.has(pt)) return fidKey(u32(o), ctx);
    return `i${u32(o)}`;
  };
  const comparison =
    type & 0x04 ? fidKey(u32(4), ctx) : `f${floatKey(data.readFloatLE(4), { d: 6, scale: 1 })}`;
  const runOn = u32(20);
  const reference = runOn === 2 ? fidKey(u32(24), ctx) : "-";
  // paramètre 3 absent : -1, la valeur par défaut de xEdit
  const p3 = data.length >= 32 ? data.readInt32LE(28) : -1;
  return `CTDA:${type}/${comparison}/${fn}/${param(12, 1)}/${param(16, 2)}/${runOn}/${reference}/${p3}`;
}
