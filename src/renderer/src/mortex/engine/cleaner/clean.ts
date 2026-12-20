/**
 * Nettoyeur de plugins de mORTEX, l'équivalent du « Quick Auto Clean » de xEdit :
 *  - ITM : un enregistrement identique à toutes ses versions dans les maîtres (selon les
 *    règles de comparaison de xEdit) est retiré, sauf s'il porte des enfants modifiés ;
 *  - UDR : une référence supprimée est rétablie à partir de sa dernière version, désactivée,
 *    enfouie sous le sol (Z = -30000, sauf persistante), avec le joueur comme parent
 *    d'activation inversé ;
 *  - les navmeshes supprimés sont seulement signalés (aucun outil ne les répare seul).
 * Prudence d'abord : un enregistrement n'est comparé que si les maîtres du plugin et ceux du
 * fichier qui porte chacune de ses versions ont la même numérotation ; sinon il est laissé tel
 * quel et compté comme « non vérifiable ».
 */
import {
  FLAG_COMPRESSED,
  FLAG_DELETED,
  FLAG_DISABLED,
  FLAG_PERSISTENT,
  type IGroup,
  type INode,
  type IRecord,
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
};
const UNUSED: Record<string, Array<[number, number]>> = {
  "CELL.XCLC": [[9, 12]], // grille : 3 octets après les drapeaux du terrain
  "LAND.BTXT": [[5, 6]], // couche de base : 1 octet après le quadrant
  "LAND.ATXT": [[5, 6]], // couche alpha : idem
  "LAND.VHGT": [[1093, 1096]], // carte des hauteurs : 3 octets de fin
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
export function canonical(type: string, data: Buffer): string[] {
  const skip = IGNORED[type];
  const out: string[] = [];
  for (const sub of readSubrecords(data)) {
    if (skip?.has(sub.type)) continue;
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
  return type === "LAND" ? sortLandLayers(out) : out;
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

export function sameRecord(a: IRecord, b: IRecord): boolean {
  if ((a.flags & ~FLAG_COMPRESSED) !== (b.flags & ~FLAG_COMPRESSED)) return false;
  const da = recordData(a);
  const db = recordData(b);
  if (da.equals(db)) return true;
  const ca = canonical(a.type, da);
  const cb = canonical(b.type, db);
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
  /** le fichier nettoyé, absent s'il n'y avait rien à faire */
  output?: Buffer;
}

interface IVersion {
  rec: IRecord;
  comparable: boolean;
}

export function cleanPlugin(
  pluginBuf: Buffer,
  masters: Map<string, Buffer>,
  baseMaster: string,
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
      list.push({ rec: recordAt(buf, at.offset), comparable });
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

  for (const [fid, rec] of overrides) {
    const deleted = (rec.flags & FLAG_DELETED) !== 0;
    if (deleted && rec.type === "NAVM") {
      report.navmeshDeleted += 1;
      continue;
    }
    const chain = versions.get(fid) ?? [];
    if (chain.some((v) => !v.comparable)) {
      report.unverifiable += 1;
      if (deleted && REF_TYPES.has(rec.type)) report.udrUnfixable += 1;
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
    if (chain.length > 0 && chain.every((v) => sameRecord(rec, v.rec))) itm.add(rec);
  }

  // retrait des ITM ; un parent reste s'il garde des enfants, un groupe vidé disparaît
  const removedIds: number[] = [];
  const prune = (nodes: INode[]): INode[] => {
    const out: INode[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.kind === "group") {
        const before = node.children.length;
        node.children = prune(node.children);
        if (node.children.length > 0 || before === 0) out.push(node);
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
        const before = childGroup.children.length;
        childGroup.children = prune(childGroup.children);
        const keepGroup = childGroup.children.length > 0 || before === 0;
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
