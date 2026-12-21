/**
 * Lecture et réécriture complètes d'un plugin Bethesda (format à en-têtes de 24 octets :
 * Skyrim LE/SE/VR, Enderal, Fallout 3/NV/4). Un enregistrement inchangé est réécrit octet
 * pour octet (données compressées comprises) : seul ce que le nettoyeur touche change.
 */
import { deflateSync, inflateSync } from "node:zlib";

export const HEADER_SIZE = 24;
export const FLAG_ESM = 0x1;
export const FLAG_DELETED = 0x20;
export const FLAG_PERSISTENT = 0x400;
export const FLAG_DISABLED = 0x800;
export const FLAG_COMPRESSED = 0x40000;

export interface IRecord {
  kind: "record";
  type: string;
  flags: number;
  formId: number;
  /** octets 16 à 24 de l'en-tête (horodatage, contrôle de version, version du format) */
  tail: Buffer;
  /** données telles qu'écrites dans le fichier (compressées si le drapeau l'indique) */
  raw: Buffer;
}

export interface IGroup {
  kind: "group";
  label: Buffer;
  groupType: number;
  tail: Buffer;
  children: INode[];
}

export type INode = IRecord | IGroup;

export interface IPlugin {
  header: IRecord;
  nodes: INode[];
}

export interface ISubrecord {
  type: string;
  data: Buffer;
}

function parseNodes(buf: Buffer, start: number, end: number): INode[] {
  const nodes: INode[] = [];
  let o = start;
  while (o < end) {
    if (o + HEADER_SIZE > end) throw new Error(`truncated header at ${o}`);
    const type = buf.toString("latin1", o, o + 4);
    if (type === "GRUP") {
      const size = buf.readUInt32LE(o + 4);
      if (size < HEADER_SIZE || o + size > end) throw new Error(`bad group size at ${o}`);
      nodes.push({
        kind: "group",
        label: Buffer.from(buf.subarray(o + 8, o + 12)),
        groupType: buf.readInt32LE(o + 12),
        tail: Buffer.from(buf.subarray(o + 16, o + 24)),
        children: parseNodes(buf, o + HEADER_SIZE, o + size),
      });
      o += size;
    } else {
      const size = buf.readUInt32LE(o + 4);
      if (o + HEADER_SIZE + size > end) throw new Error(`bad record size at ${o}`);
      nodes.push({
        kind: "record",
        type,
        flags: buf.readUInt32LE(o + 8),
        formId: buf.readUInt32LE(o + 12),
        tail: Buffer.from(buf.subarray(o + 16, o + 24)),
        raw: buf.subarray(o + HEADER_SIZE, o + HEADER_SIZE + size),
      });
      o += HEADER_SIZE + size;
    }
  }
  return nodes;
}

export function parsePlugin(buf: Buffer): IPlugin {
  const nodes = parseNodes(buf, 0, buf.length);
  const header = nodes.shift();
  if (header === undefined || header.kind !== "record" || header.type !== "TES4") {
    throw new Error("not a plugin: missing TES4 header");
  }
  return { header, nodes };
}

function nodeSize(node: INode): number {
  if (node.kind === "record") return HEADER_SIZE + node.raw.length;
  return HEADER_SIZE + node.children.reduce((sum, child) => sum + nodeSize(child), 0);
}

function writeNode(node: INode, out: Buffer, o: number): number {
  if (node.kind === "record") {
    out.write(node.type, o, 4, "latin1");
    out.writeUInt32LE(node.raw.length, o + 4);
    out.writeUInt32LE(node.flags >>> 0, o + 8);
    out.writeUInt32LE(node.formId >>> 0, o + 12);
    node.tail.copy(out, o + 16);
    node.raw.copy(out, o + HEADER_SIZE);
    return o + HEADER_SIZE + node.raw.length;
  }
  const size = nodeSize(node);
  out.write("GRUP", o, 4, "latin1");
  out.writeUInt32LE(size, o + 4);
  node.label.copy(out, o + 8);
  out.writeInt32LE(node.groupType, o + 12);
  node.tail.copy(out, o + 16);
  let p = o + HEADER_SIZE;
  for (const child of node.children) p = writeNode(child, out, p);
  return p;
}

export function writePlugin(plugin: IPlugin): Buffer {
  const all: INode[] = [plugin.header, ...plugin.nodes];
  const out = Buffer.alloc(all.reduce((sum, node) => sum + nodeSize(node), 0));
  let o = 0;
  for (const node of all) o = writeNode(node, out, o);
  return out;
}

/** Données d'un enregistrement, décompressées si besoin. */
export function recordData(rec: IRecord): Buffer {
  if ((rec.flags & FLAG_COMPRESSED) === 0) return rec.raw;
  if (rec.raw.length < 4) return Buffer.alloc(0);
  return inflateSync(rec.raw.subarray(4));
}

export function setRecordData(rec: IRecord, data: Buffer, compress: boolean): void {
  if (compress) {
    const packed = deflateSync(data);
    const raw = Buffer.alloc(4 + packed.length);
    raw.writeUInt32LE(data.length, 0);
    packed.copy(raw, 4);
    rec.raw = raw;
    rec.flags |= FLAG_COMPRESSED;
  } else {
    rec.raw = data;
    rec.flags &= ~FLAG_COMPRESSED;
  }
}

export function readSubrecords(data: Buffer): ISubrecord[] {
  const out: ISubrecord[] = [];
  let o = 0;
  let bigSize: number | undefined;
  while (o + 6 <= data.length) {
    const type = data.toString("latin1", o, o + 4);
    let size = data.readUInt16LE(o + 4);
    o += 6;
    if (type === "XXXX") {
      bigSize = data.readUInt32LE(o);
      o += size;
      continue;
    }
    if (bigSize !== undefined) {
      size = bigSize;
      bigSize = undefined;
    }
    out.push({ type, data: data.subarray(o, o + size) });
    o += size;
  }
  return out;
}

export function writeSubrecords(list: ISubrecord[]): Buffer {
  const parts: Buffer[] = [];
  for (const sub of list) {
    if (sub.data.length > 0xffff) {
      const xxxx = Buffer.alloc(10);
      xxxx.write("XXXX", 0, 4, "latin1");
      xxxx.writeUInt16LE(4, 4);
      xxxx.writeUInt32LE(sub.data.length, 6);
      const head = Buffer.alloc(6);
      head.write(sub.type, 0, 4, "latin1");
      head.writeUInt16LE(0, 4);
      parts.push(xxxx, head, sub.data);
    } else {
      const head = Buffer.alloc(6);
      head.write(sub.type, 0, 4, "latin1");
      head.writeUInt16LE(sub.data.length, 4);
      parts.push(head, sub.data);
    }
  }
  return Buffer.concat(parts);
}

/** Les fichiers maîtres déclarés dans l'en-tête (sous-enregistrements MAST). */
export function masterNames(header: IRecord): string[] {
  return readSubrecords(recordData(header))
    .filter((sub) => sub.type === "MAST")
    .map((sub) => sub.data.toString("latin1").replace(/\0.*$/s, ""));
}

/**
 * Parcourt un fichier sans le mettre en arbre et rend la position des enregistrements voulus :
 * c'est ainsi qu'on lit un maître de plusieurs centaines de Mo sans tout charger en objets.
 */
export function indexRecords(
  buf: Buffer,
  wanted: Set<number>,
): Map<number, { offset: number; flags: number; size: number; type: string }> {
  const found = new Map<number, { offset: number; flags: number; size: number; type: string }>();
  let o = 0;
  while (o + HEADER_SIZE <= buf.length) {
    const type = buf.toString("latin1", o, o + 4);
    if (type === "GRUP") {
      o += HEADER_SIZE;
      continue;
    }
    const size = buf.readUInt32LE(o + 4);
    const formId = buf.readUInt32LE(o + 12);
    if (wanted.has(formId)) {
      found.set(formId, { offset: o, flags: buf.readUInt32LE(o + 8), size, type });
    }
    o += HEADER_SIZE + size;
  }
  return found;
}

/** Tous les FormID des enregistrements d'un fichier (sans les mettre en arbre). */
export function allFormIds(buf: Buffer): Set<number> {
  const ids = new Set<number>();
  let o = 0;
  while (o + HEADER_SIZE <= buf.length) {
    if (buf.toString("latin1", o, o + 4) === "GRUP") {
      o += HEADER_SIZE;
      continue;
    }
    ids.add(buf.readUInt32LE(o + 12));
    o += HEADER_SIZE + buf.readUInt32LE(o + 4);
  }
  return ids;
}

/** Un enregistrement lu à une position connue (voir indexRecords). */
export function recordAt(buf: Buffer, offset: number): IRecord {
  const size = buf.readUInt32LE(offset + 4);
  return {
    kind: "record",
    type: buf.toString("latin1", offset, offset + 4),
    flags: buf.readUInt32LE(offset + 8),
    formId: buf.readUInt32LE(offset + 12),
    tail: Buffer.from(buf.subarray(offset + 16, offset + 24)),
    raw: buf.subarray(offset + HEADER_SIZE, offset + HEADER_SIZE + size),
  };
}
