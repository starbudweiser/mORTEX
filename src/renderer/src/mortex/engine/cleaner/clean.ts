/**
 * Nettoyeur de plugins de mORTEX, l'équivalent du « Quick Auto Clean » de xEdit :
 *  - ITM : un enregistrement identique à toutes ses versions dans les maîtres (selon les
 *    règles de comparaison de xEdit) est retiré, sauf s'il porte des enfants modifiés ;
 *  - UDR : une référence supprimée est rétablie à partir de sa dernière version, désactivée,
 *    enfouie sous le sol (Z = -30000, sauf persistante), avec le joueur comme parent
 *    d'activation inversé ;
 *  - les navmeshes supprimés sont seulement signalés (aucun outil ne les répare seul).
 * Prudence d'abord : quand un maître ne numérote pas ses propres maîtres comme le plugin
 * (HearthFires.esm et Dragonborn.esm n'ont pas Dawnguard.esm), les FormID de sa version sont
 * traduits dans la numérotation du plugin. Une différence n'est attribuée à la numérotation que
 * si elle touche seulement l'octet de fichier d'un FormID qui existe ; et des octets égaux qui
 * pourraient désigner des enregistrements différents d'une numérotation à l'autre rendent
 * l'enregistrement « non vérifiable » : il est alors laissé tel quel.
 */
import {
  allFormIds,
  FLAG_COMPRESSED,
  FLAG_DELETED,
  FLAG_DISABLED,
  FLAG_PERSISTENT,
  type IGroup,
  type INode,
  type IRecord,
  type ISubrecord,
  indexRecords,
  masterNames,
  parsePlugin,
  readSubrecords,
  recordAt,
  recordData,
  setRecordData,
  writePlugin,
  writeSubrecords,
} from "./esp";
import { ctdaKey, type FormIdMap, memberOrder, recordIndex, subrecordKey, vmadKey } from "./schema";
import { type IStringSource, isLocalized, isLString, lstringText } from "./strings";

/** Types de références placées qu'un UDR concerne (Skyrim, Fallout 4). */
const REF_TYPES = new Set([
  "REFR",
  "ACHR",
  "ACRE",
  "PGRE",
  "PMIS",
  "PARW",
  "PBEA",
  "PFLA",
  "PCON",
  "PBAR",
  "PHZD",
]);
/** Groupes d'enfants qui suivent leur enregistrement parent (monde, cellule, sujet de dialogue). */
const CHILD_GROUPS = new Set([1, 6, 7]);
const PLAYER_REF = 0x14;

/**
 * Règles de comparaison de xEdit (définitions TES5) : un sous-enregistrement « cpIgnore » ne
 * compte pas, des octets « Unused » non plus, un tableau trié se compare sans son ordre.
 * Tout le reste se compare octet pour octet : ce qui n'est pas connu ici n'est jamais déclaré
 * identique à tort, au pire un ITM reste en place.
 */
const IGNORED: Record<string, Set<string>> = {
  DIAL: new Set(["TIFC"]), // nombre de répliques, recalculé
  CELL: new Set(["LNAM"]), // ancien emplacement des drapeaux, ignoré
  TACT: new Set(["PNAM", "FNAM"]),
  CSTY: new Set(["CSMD"]),
  PERK: new Set(["PRKF"]), // marqueur de fin
  MESG: new Set(["INAM"]), // icône inutilisée
  MATO: new Set(["DNAM"]),
  REFR: new Set(["XPTL", "XMBP", "SCHR", "SCTX"]), // restes inutilisés
  SOUN: new Set(["FNAM", "SNDD"]),
  WATR: new Set(["MNAM"]),
  WRLD: new Set(["NNAM"]),
};
/**
 * « Bénin si ajouté » (cpBenignIfAdded) : un sous-enregistrement que le plugin ajoute alors que
 * le maître ne l'a pas ne rend pas l'enregistrement différent. C'est l'emplacement (XLRL) que
 * le Creation Kit ajoute aux références qu'il réenregistre.
 */
const BENIGN_IF_ADDED = new Set(["XLRL"]);
const UNUSED: Record<string, Array<[number, number]>> = {
  "CELL.XCLC": [[9, 12]], // grille : 3 octets après les drapeaux du terrain
  "LAND.BTXT": [[5, 6]], // couche de base : 1 octet après le quadrant
  "LAND.ATXT": [[5, 6]], // couche alpha : idem
  "LAND.VHGT": [[1093, 1096]], // carte des hauteurs : 3 octets de fin
  "*.VMAD": [[0, 4]], // version et format des scripts
  "*.CTDA": [
    [1, 4], // condition : remplissage après le type
    [10, 12], // et après la fonction
  ],
};
/** Tableaux triés (wbArrayS) : taille d'un élément et octets inutilisés de chaque élément. */
const SORTED: Record<string, { size: number; unused?: Array<[number, number]> }> = {
  "CELL.XCLR": { size: 4 }, // régions
  "*.KWDA": { size: 4 }, // mots-clés
  "LAND.VTXT": { size: 8, unused: [[2, 4]] }, // opacités d'une couche alpha
};

/** Géométrie de navmesh : les liens d'arêtes sont ignorés, les liens de portes forment un tableau trié. */
function canonicalNvnm(data: Buffer): Buffer {
  try {
    let o = 16;
    const vertices = data.readUInt32LE(o);
    o += 4 + vertices * 12;
    const triangles = data.readUInt32LE(o);
    o += 4 + triangles * 16;
    const edgeStart = o;
    const edges = data.readUInt32LE(o);
    o += 4 + edges * 10;
    const doors = data.readUInt32LE(o);
    const doorStart = o + 4;
    const doorEnd = doorStart + doors * 10;
    if (doorEnd > data.length) return data;
    const list: Buffer[] = [];
    for (let d = doorStart; d < doorEnd; d += 10) list.push(data.subarray(d, d + 10));
    list.sort(Buffer.compare);
    return Buffer.concat([
      data.subarray(0, edgeStart),
      data.subarray(o, doorStart),
      ...list,
      data.subarray(doorEnd),
    ]);
  } catch {
    return data;
  }
}

/** Forme comparable d'un enregistrement : ses sous-enregistrements, normalisés selon xEdit. */
export function canonical(
  type: string,
  data: Buffer,
  strings?: IStringSource,
  fidMap?: FormIdMap,
): string[] {
  const skip = IGNORED[type];
  const schema = recordIndex(type);
  const out: string[] = [];
  // éléments des listes triées (wbRArrayS) : regroupés puis triés à la fin
  const units: Array<{ at: number; first: string; sigs: Set<string> }> = [];
  const subs = readSubrecords(data);
  // cellule intérieure : xEdit ignore sa hauteur d'eau (wbCELLXCLWGetConflictPriority)
  const interior = type === "CELL" && (subs.find((x) => x.type === "DATA")?.data[0] ?? 0) & 1;
  for (const sub of subs) {
    if (skip?.has(sub.type)) continue;
    if (interior && sub.type === "XCLW") continue;
    // scripts Papyrus : lus comme xEdit (scripts et propriétés sans leur ordre)
    if (sub.type === "VMAD") {
      const key = vmadKey(sub.data, fidMap, type);
      if (key !== undefined) {
        out.push(`VMAD:${key}`);
        continue;
      }
    }
    // d'abord le schéma de xEdit ; s'il ne sait pas lire ce champ, les règles ci-dessous
    const info = schema?.get(sub.type);
    if (info) {
      if (info.p === "ignore") continue;
      // condition : paramètres lus selon la fonction, comme xEdit
      const key =
        sub.type === "CTDA" ? ctdaKey(sub.data, fidMap) : subrecordKey(info, sub, strings, fidMap);
      // un texte vide vaut un champ absent
      if (key !== undefined && info.v.t === "str" && key === `${sub.type}:s`) continue;
      if (key !== undefined) {
        if (info.sortedUnit !== undefined && info.unitSigs !== undefined) {
          units.push({ at: out.length, first: info.sortedUnit, sigs: info.unitSigs });
        }
        out.push(key);
        continue;
      }
    }
    if (sub.type === "CTDA") {
      const key = ctdaKey(sub.data, fidMap);
      if (key !== undefined) {
        out.push(key);
        continue;
      }
    }
    // un texte localisé se compare par son texte, pas par son numéro (propre à chaque fichier)
    if (strings !== undefined && isLString(type, sub.type)) {
      const text = lstringText(strings, sub.data);
      if (text !== undefined) {
        out.push(`${sub.type}=${text}`);
        continue;
      }
    }
    let buf = sub.data;
    const ranges = UNUSED[`${type}.${sub.type}`] ?? UNUSED[`*.${sub.type}`];
    if (ranges !== undefined) {
      buf = Buffer.from(buf);
      for (const [from, to] of ranges)
        buf.fill(0, Math.min(from, buf.length), Math.min(to, buf.length));
    }
    const sorted = SORTED[`${type}.${sub.type}`] ?? SORTED[`*.${sub.type}`];
    if (sorted !== undefined && buf.length % sorted.size === 0) {
      const items: Buffer[] = [];
      for (let i = 0; i < buf.length; i += sorted.size) {
        const item = Buffer.from(buf.subarray(i, i + sorted.size));
        for (const [from, to] of sorted.unused ?? []) item.fill(0, from, to);
        items.push(item);
      }
      buf = Buffer.concat(items.sort(Buffer.compare));
    }
    if (type === "NAVM" && sub.type === "NVNM") buf = canonicalNvnm(buf);
    out.push(`${sub.type}:${buf.toString("hex")}`);
  }
  const sorted = byMember(type, units.length > 0 ? sortUnits(out, units) : out);
  return type === "LAND" ? sortLandLayers(sorted) : sorted;
}

/**
 * Champs rangés dans l'ordre des membres de xEdit : deux fichiers qui écrivent les mêmes champs
 * dans un autre ordre (XOWN avant XNDP, ou l'inverse) donnent le même enregistrement. Les champs
 * d'un même membre (une liste, un groupe) gardent leur ordre. Si un champ n'est pas dans la
 * définition, l'ordre du fichier est gardé.
 */
function byMember(type: string, keys: string[]): string[] {
  const rank = memberOrder(type);
  if (rank === null) return keys;
  const ranked = keys.map((key, at) => ({ key, at, r: rank.get(key.slice(0, 4)) }));
  if (ranked.some((x) => x.r === undefined || x.r < 0)) return keys;
  return ranked.sort((a, b) => (a.r ?? 0) - (b.r ?? 0) || a.at - b.at).map((x) => x.key);
}

/**
 * Liste triée de xEdit (par exemple les objets d'un conteneur, CNTO suivi de COED) : chaque
 * élément commence par sa première signature ; les éléments qui se suivent sont comparés
 * sans leur ordre.
 */
function sortUnits(
  keys: string[],
  marks: Array<{ at: number; first: string; sigs: Set<string> }>,
): string[] {
  const out: string[] = [];
  const at = new Map(marks.map((m) => [m.at, m]));
  let i = 0;
  while (i < keys.length) {
    const mark = at.get(i);
    if (mark === undefined || !keys[i].startsWith(`${mark.first}:`)) {
      out.push(keys[i++]);
      continue;
    }
    const run: string[] = [];
    while (i < keys.length) {
      const m = at.get(i);
      if (m === undefined || m.first !== mark.first || !keys[i].startsWith(`${mark.first}:`)) break;
      let unit = keys[i++];
      while (i < keys.length) {
        const n = at.get(i);
        if (n === undefined || n.first !== mark.first || keys[i].startsWith(`${mark.first}:`))
          break;
        unit += `\u0001${keys[i++]}`;
      }
      run.push(unit);
    }
    run.sort();
    for (const unit of run) out.push(...unit.split("\u0001"));
  }
  return out;
}

/** Les couches d'un terrain forment un tableau trié : une base (BTXT) ou une alpha (ATXT + VTXT). */
function sortLandLayers(subs: string[]): string[] {
  const isLayer = (s: string) => /^(BTXT|ATXT|VTXT):/.test(s);
  const first = subs.findIndex(isLayer);
  if (first < 0) return subs;
  let last = first;
  while (last < subs.length && isLayer(subs[last])) last++;
  const units: string[] = [];
  for (let i = first; i < last; i++) {
    if (subs[i].startsWith("VTXT:") && units.length > 0) units[units.length - 1] += `|${subs[i]}`;
    else units.push(subs[i]);
  }
  units.sort();
  return [...subs.slice(0, first), ...units, ...subs.slice(last)];
}

export function sameRecord(
  a: IRecord,
  b: IRecord,
  sa?: IStringSource,
  sb?: IStringSource,
  fidMapB?: FormIdMap,
): boolean {
  if ((a.flags & ~FLAG_COMPRESSED) !== (b.flags & ~FLAG_COMPRESSED)) return false;
  const da = recordData(a);
  const db = recordData(b);
  // octets égaux : identiques, sauf si les deux fichiers ont des tables de textes ou des
  // numérotations différentes
  if (da.equals(db) && (sa === undefined || sb === undefined) && fidMapB === undefined) return true;
  let ca = canonical(a.type, da, sa && sb ? sa : undefined);
  const cb = canonical(b.type, db, sa && sb ? sb : undefined, fidMapB);
  const benign = new Set(REF_TYPES.has(a.type) ? BENIGN_IF_ADDED : []);
  for (const [sig, info] of recordIndex(a.type) ?? []) {
    if (info?.p === "benignIfAdded") benign.add(sig);
  }
  for (const sig of benign) {
    const has = (x: string) => x.startsWith(`${sig}:`) || x.startsWith(`${sig}=`);
    if (!cb.some(has)) ca = ca.filter((x) => !has(x));
  }
  return ca.length === cb.length && ca.every((x, i) => x === cb[i]);
}

export interface ICleanReport {
  itm: number;
  udr: number;
  /** références supprimées qu'on ne peut pas rétablir (version du maître introuvable ou non comparable) */
  udrUnfixable: number;
  navmeshDeleted: number;
  /** enregistrements dont une version est dans un maître à numérotation différente */
  unverifiable: number;
  /** ITM retirés par type d'enregistrement */
  removedByType: Record<string, number>;
  /** ITM gardés parce que des enfants modifiés en dépendent (cellules, sujets de dialogue) */
  keptParents: number;
  /** FormID (numérotation du plugin) des enregistrements identiques retirés */
  removedFormIds?: number[];
  /** le fichier nettoyé, absent s'il n'y avait rien à faire */
  output?: Buffer;
}

interface IVersion {
  rec: IRecord;
  comparable: boolean;
  /** numérotation des fichiers dans le maître qui porte cette version */
  names: string[];
}

type Verdict = "same" | "different" | "unknown";

/**
 * Compare la version d'un enregistrement plugin à celle d'un maître numéroté autrement.
 * `inPlugin` et `inMaster` donnent le fichier désigné par un octet de FormID dans chaque
 * numérotation ; `exists(fichier, id24)` dit si ce fichier définit cet enregistrement.
 */
export function compareAcross(
  rec: IRecord,
  version: IRecord,
  inPlugin: (index: number) => string | undefined,
  inMaster: (index: number) => string | undefined,
  exists: (file: string, low: number) => boolean,
  stringsPlugin?: IStringSource,
  stringsMaster?: IStringSource,
): Verdict {
  const texts = stringsPlugin !== undefined && stringsMaster !== undefined;
  if ((rec.flags & ~FLAG_COMPRESSED) !== (version.flags & ~FLAG_COMPRESSED)) return "different";

  // FormID d'un champ que le schéma décrit : traduit fichier par fichier
  const toPlugin = new Map<string, number>();
  for (let i = 0; i < 256; i++) {
    const name = inPlugin(i);
    if (name !== undefined && !toPlugin.has(name)) toPlugin.set(name, i);
  }
  const fidMap: FormIdMap = (formId) => {
    const file = inMaster(formId >>> 24);
    const idx = file === undefined ? undefined : toPlugin.get(file);
    return idx === undefined ? undefined : ((idx << 24) | (formId & 0xffffff)) >>> 0;
  };

  const sa = readSubrecords(recordData(rec));
  const sb = readSubrecords(recordData(version));
  const schema = recordIndex(rec.type);
  /** Champ lu d'après sa structure (schéma, scripts, texte localisé) : ses FormID sont connus. */
  const typed = (sub: ISubrecord): boolean => {
    if (IGNORED[rec.type]?.has(sub.type)) return true;
    if (texts && isLString(rec.type, sub.type)) return true;
    if (sub.type === "VMAD") {
      const key = vmadKey(sub.data, undefined, rec.type);
      // une fin de scripts non lue garde ses octets bruts : traduite comme eux
      if (key !== undefined && !key.includes("#x:")) return true;
    }
    if (sub.type === "CTDA" && ctdaKey(sub.data) !== undefined) return true;
    const info = schema?.get(sub.type);
    return !!info && (info.p === "ignore" || subrecordKey(info, sub) !== undefined);
  };

  // les autres champs : traduits octet par octet face au même champ du plugin
  const peers = new Map<string, ISubrecord[]>();
  for (const x of sa) peers.set(x.type, [...(peers.get(x.type) ?? []), x]);
  const seen = new Map<string, number>();
  const raw: Array<{ data: Buffer; done: Set<number> }> = [];
  const translated: ISubrecord[] = sb.map((sub) => {
    const nth = seen.get(sub.type) ?? 0;
    seen.set(sub.type, nth + 1);
    if (typed(sub)) return sub;
    const b = Buffer.from(sub.data);
    const done = new Set<number>();
    const peer = peers.get(sub.type)?.[nth];
    if (peer !== undefined && peer.data.length === b.length) {
      // un octet différent qui est l'octet de fichier d'un FormID renuméroté est traduit
      const a = peer.data;
      for (let p = 3; p < a.length; p++) {
        if (a[p] === b[p]) continue;
        const o = p - 3;
        const low = a.readUInt32LE(o) & 0xffffff;
        if ((b.readUInt32LE(o) & 0xffffff) !== low) continue;
        const file = inMaster(b[p]);
        if (file === undefined || file !== inPlugin(a[p]) || !exists(file, low)) continue;
        b[p] = a[p];
        done.add(o);
      }
    }
    raw.push({ data: b, done });
    return { type: sub.type, data: b };
  });
  const copy: IRecord = {
    ...version,
    flags: version.flags & ~FLAG_COMPRESSED,
    raw: writeSubrecords(translated),
  };
  if (!sameRecord(rec, copy, stringsPlugin, stringsMaster, fidMap)) return "different";

  // identiques : encore faut-il que, dans les champs lus octet par octet, des octets égaux ne
  // désignent pas deux enregistrements différents d'une numérotation à l'autre
  for (const { data: b, done } of raw) {
    for (let o = 0; o + 4 <= b.length; o++) {
      if (done.has(o)) continue;
      const idx = b[o + 3];
      const fp = inPlugin(idx);
      const fm = inMaster(idx);
      if (fp === fm) continue;
      const low = b.readUInt32LE(o) & 0xffffff;
      if ((fp !== undefined && exists(fp, low)) || (fm !== undefined && exists(fm, low))) {
        return "unknown";
      }
    }
  }
  return "same";
}

export interface ICleanStrings {
  /** tables de textes du plugin (s'il est localisé) */
  plugin?: IStringSource["lookup"];
  /** tables de textes de chaque maître, par nom en minuscules */
  masters?: Map<string, IStringSource["lookup"]>;
}

export function cleanPlugin(
  pluginBuf: Buffer,
  masters: Map<string, Buffer>,
  baseMaster: string,
  strings?: ICleanStrings,
): ICleanReport {
  const plugin = parsePlugin(pluginBuf);
  const own = masterNames(plugin.header).map((n) => n.toLowerCase());

  // tous les enregistrements qui remplacent ceux d'un maître
  const overrides = new Map<number, IRecord>();
  const walk = (nodes: INode[]) => {
    for (const node of nodes) {
      if (node.kind === "group") walk(node.children);
      else if (node.formId >>> 24 < own.length) overrides.set(node.formId, node);
    }
  };
  walk(plugin.nodes);

  // toutes les versions de chacun dans les maîtres, de l'origine à la plus récente
  const versions = new Map<number, IVersion[]>();
  for (let pos = 0; pos < own.length; pos++) {
    const buf = masters.get(own[pos]);
    if (buf === undefined) continue;
    const theirs = masterNames(recordAt(buf, 0)).map((n) => n.toLowerCase());
    const comparable = theirs.length === pos && theirs.every((name, i) => name === own[i]);
    // numéro du même enregistrement dans la numérotation de ce maître
    const toTheirs = new Map<number, number>();
    for (const fid of overrides.keys()) {
      const origin = own[fid >>> 24];
      const idx = origin === own[pos] ? theirs.length : theirs.indexOf(origin);
      if (idx < 0) continue;
      toTheirs.set(((idx << 24) | (fid & 0xffffff)) >>> 0, fid);
    }
    for (const [theirId, at] of indexRecords(buf, new Set(toTheirs.keys()))) {
      const fid = toTheirs.get(theirId)!;
      const list = versions.get(fid) ?? [];
      list.push({ rec: recordAt(buf, at.offset), comparable, names: [...theirs, own[pos]] });
      versions.set(fid, list);
    }
  }

  const report: ICleanReport = {
    itm: 0,
    udr: 0,
    udrUnfixable: 0,
    navmeshDeleted: 0,
    unverifiable: 0,
    removedByType: {},
    keptParents: 0,
  };
  const removed = (rec: IRecord) => {
    report.itm += 1;
    report.removedByType[rec.type] = (report.removedByType[rec.type] ?? 0) + 1;
    removedIds.push(rec.formId);
  };
  const itm = new Set<IRecord>();
  const baseIdx = own.indexOf(baseMaster.toLowerCase());

  // pour traduire les FormID : fichiers chargés et leurs enregistrements (lus à la demande)
  const self = "\u0000plugin";
  const pluginNames = [...own, self];
  const files = new Map<string, Buffer>([[self, pluginBuf]]);
  for (const name of own) {
    const buf = masters.get(name);
    if (buf !== undefined) files.set(name, buf);
  }
  const idCache = new Map<string, { ids: Set<number>; count: number } | null>();
  const exists = (file: string, low: number): boolean => {
    let entry = idCache.get(file);
    if (entry === undefined) {
      const buf = files.get(file);
      entry =
        buf === undefined
          ? null
          : {
              ids: allFormIds(buf),
              count: file === self ? own.length : masterNames(recordAt(buf, 0)).length,
            };
      idCache.set(file, entry);
    }
    // un fichier qu'on ne peut pas lire : supposer que l'enregistrement existe (prudence)
    if (entry === null) return true;
    return entry.ids.has(((entry.count << 24) | low) >>> 0);
  };
  // textes : seulement si on les a demandés (sinon comparaison des octets, comme avant)
  const sourceOf = (name: string): IStringSource | undefined => {
    if (strings === undefined) return undefined;
    const buf = files.get(name);
    if (buf === undefined) return undefined;
    return {
      localized: isLocalized(recordAt(buf, 0).flags),
      lookup: name === self ? strings.plugin : strings.masters?.get(name),
    };
  };
  const pluginSource = sourceOf(self);
  const verdict = (rec: IRecord, v: IVersion): Verdict => {
    const masterSource = sourceOf(v.names[v.names.length - 1]);
    return v.comparable
      ? sameRecord(rec, v.rec, pluginSource, masterSource)
        ? "same"
        : "different"
      : compareAcross(
          rec,
          v.rec,
          (i) => pluginNames[i],
          (i) => v.names[i],
          exists,
          pluginSource,
          masterSource,
        );
  };

  for (const [fid, rec] of overrides) {
    const deleted = (rec.flags & FLAG_DELETED) !== 0;
    if (deleted && rec.type === "NAVM") {
      report.navmeshDeleted += 1;
      continue;
    }
    const chain = versions.get(fid) ?? [];
    if (deleted && chain.some((v) => !v.comparable)) {
      report.unverifiable += 1;
      if (REF_TYPES.has(rec.type)) report.udrUnfixable += 1;
      continue;
    }
    if (deleted) {
      if (!REF_TYPES.has(rec.type)) continue;
      // comme xEdit : données reprises de la dernière version non supprimée
      const source = [...chain].reverse().find((v) => (v.rec.flags & FLAG_DELETED) === 0);
      if (source === undefined) {
        report.udrUnfixable += 1;
        continue;
      }
      undelete(rec, source.rec, baseIdx);
      report.udr += 1;
      continue;
    }
    // identique à l'origine ET à chaque version intermédiaire (sinon il rétablit l'original)
    if (chain.length === 0) continue;
    const verdicts = chain.map((v) => verdict(rec, v));
    if (verdicts.includes("different")) continue;
    if (verdicts.includes("unknown")) {
      report.unverifiable += 1;
      continue;
    }
    itm.add(rec);
  }

  // retrait des ITM ; un parent reste s'il garde des enfants, un groupe vidé disparaît
  const removedIds: number[] = [];
  const prune = (nodes: INode[]): INode[] => {
    const out: INode[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.kind === "group") {
        // comme xEdit : un groupe sans enfant (vide dès le départ ou vidé) disparaît
        node.children = prune(node.children);
        if (node.children.length > 0) out.push(node);
        continue;
      }
      const next = nodes[i + 1];
      const childGroup =
        next?.kind === "group" &&
        CHILD_GROUPS.has(next.groupType) &&
        next.label.readUInt32LE(0) === node.formId
          ? (next as IGroup)
          : undefined;
      if (childGroup !== undefined) {
        childGroup.children = prune(childGroup.children);
        const keepGroup = childGroup.children.length > 0;
        if (itm.has(node) && !keepGroup) {
          removed(node);
        } else {
          if (itm.has(node)) report.keptParents += 1;
          out.push(node);
          if (keepGroup) out.push(childGroup);
        }
        i += 1;
        continue;
      }
      if (itm.has(node)) {
        removed(node);
      } else {
        out.push(node);
      }
    }
    return out;
  };
  plugin.nodes = prune(plugin.nodes);

  report.removedFormIds = removedIds;
  if (report.itm === 0 && report.udr === 0) return report;

  updateHeader(plugin.header, plugin.nodes, new Set(removedIds));
  report.output = writePlugin(plugin);
  return report;
}

/** Rétablit une référence supprimée à partir de sa version dans le maître, désactivée. */
function undelete(rec: IRecord, source: IRecord, baseIdx: number): void {
  const persistent = (rec.flags & FLAG_PERSISTENT) !== 0;
  const subs = readSubrecords(recordData(source)).filter(
    (s) => s.type !== "XESP" && s.type !== "XTEL",
  );
  const dataIdx = subs.findIndex((s) => s.type === "DATA");
  if (!persistent && dataIdx >= 0 && subs[dataIdx].data.length >= 12) {
    const data = Buffer.from(subs[dataIdx].data);
    data.writeFloatLE(-30000, 8);
    subs[dataIdx] = { type: "DATA", data };
  }
  if (baseIdx >= 0) {
    const xesp = Buffer.alloc(8);
    xesp.writeUInt32LE(((baseIdx << 24) | PLAYER_REF) >>> 0, 0);
    xesp.writeUInt8(1, 4); // état inverse de celui du parent : le joueur étant actif, la référence ne l'est jamais
    subs.splice(dataIdx >= 0 ? dataIdx : subs.length, 0, { type: "XESP", data: xesp });
  }
  rec.flags = ((rec.flags & ~FLAG_DELETED & ~FLAG_COMPRESSED) | FLAG_DISABLED) >>> 0;
  setRecordData(rec, writeSubrecords(subs), false);
}

/** Recompte HEDR et retire de ONAM les remplacements qui n'existent plus. */
function updateHeader(header: IRecord, nodes: INode[], removed: Set<number>): void {
  const count = (list: INode[]): number =>
    list.reduce((sum, n) => sum + 1 + (n.kind === "group" ? count(n.children) : 0), 0);
  const subs = readSubrecords(recordData(header)).map((sub) => {
    if (sub.type === "HEDR" && sub.data.length >= 8) {
      const data = Buffer.from(sub.data);
      data.writeInt32LE(count(nodes), 4);
      return { type: sub.type, data };
    }
    if (sub.type === "ONAM" && removed.size > 0) {
      const kept: number[] = [];
      for (let o = 0; o + 4 <= sub.data.length; o += 4) {
        const fid = sub.data.readUInt32LE(o);
        if (!removed.has(fid)) kept.push(fid);
      }
      const data = Buffer.alloc(kept.length * 4);
      kept.forEach((fid, i) => data.writeUInt32LE(fid, i * 4));
      return { type: sub.type, data };
    }
    return sub;
  });
  setRecordData(header, writeSubrecords(subs), (header.flags & FLAG_COMPRESSED) !== 0);
}
