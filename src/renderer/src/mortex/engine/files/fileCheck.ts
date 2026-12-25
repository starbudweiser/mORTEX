/**
 * mORTEX : fichiers abîmés. Chaque problème vient d'une règle lue dans l'en-tête du fichier,
 * avec ses chiffres ; rien n'est signalé sans règle connue, rien n'est modifié.
 *
 *  - fait planter : DDS illisible, DDS tronqué (taille attendue d'après dimensions, format et
 *    mipmaps), mesh habillé de l'ancien Skyrim (NIF de version Bethesda 83 avec peau), NIF
 *    illisible ;
 *  - à surveiller : mesh statique de l'ancien Skyrim, texture compressée dont un côté n'est pas
 *    multiple de 4, grande texture sans mipmaps.
 */

export type IssueRule =
  | "ddsUnreadable"
  | "ddsTruncated"
  | "nifLegacy"
  | "nifLegacySkinned"
  | "nifUnreadable"
  | "ddsNotMultipleOf4"
  | "ddsNoMipmaps";

export type IssueLevel = "crash" | "watch";

export interface IFileIssue {
  rule: IssueRule;
  level: IssueLevel;
  /** chiffres de la règle, pour l'explication */
  data: Record<string, number | string>;
}

export const RULE_LEVEL: Record<IssueRule, IssueLevel> = {
  ddsUnreadable: "crash",
  ddsTruncated: "crash",
  nifLegacySkinned: "crash",
  nifLegacy: "watch",
  nifUnreadable: "crash",
  ddsNotMultipleOf4: "watch",
  ddsNoMipmaps: "watch",
};

const issue = (rule: IssueRule, data: IFileIssue["data"] = {}): IFileIssue => ({
  rule,
  level: RULE_LEVEL[rule],
  data,
});

/** octets par bloc 4 × 4 d'un format compressé, ou undefined si non compressé */
const BLOCK_BYTES: Record<string, number> = {
  BC1: 8,
  BC2: 16,
  BC3: 16,
  BC4: 8,
  BC5: 16,
  BC6H: 16,
  BC7: 16,
};
const FOURCC: Record<string, string> = {
  DXT1: "BC1",
  DXT2: "BC2",
  DXT3: "BC2",
  DXT4: "BC3",
  DXT5: "BC3",
  ATI1: "BC4",
  BC4U: "BC4",
  BC4S: "BC4",
  ATI2: "BC5",
  BC5U: "BC5",
  BC5S: "BC5",
};
/** format DXGI → [format court, bits par pixel si non compressé] */
const DXGI: Record<number, [string, number?]> = {
  2: ["RGBA32F", 128],
  10: ["RGBA16F", 64],
  24: ["RGB10A2", 32],
  28: ["RGBA8", 32],
  29: ["RGBA8", 32],
  61: ["R8", 8],
  71: ["BC1"],
  72: ["BC1"],
  74: ["BC2"],
  75: ["BC2"],
  77: ["BC3"],
  78: ["BC3"],
  80: ["BC4"],
  81: ["BC4"],
  83: ["BC5"],
  84: ["BC5"],
  87: ["BGRA8", 32],
  88: ["BGRX8", 32],
  91: ["BGRA8", 32],
  95: ["BC6H"],
  96: ["BC6H"],
  98: ["BC7"],
  99: ["BC7"],
};

const DDPF_FOURCC = 0x4;
const DDSCAPS2_CUBEMAP = 0x200;
const DX10_CUBE = 0x4;

/**
 * textures vues de près ou de loin dans le monde : celles des shaders, du ciel, des cartes de
 * hauteur, du terrain, des LOD, des cubemaps, des dégradés et de l'interface n'ont pas de
 * mipmaps exprès
 */
const NO_MIP_DIRS =
  /^textures\/(sky|physicalsky|heightmaps?|terrain|lod|cubemaps|interface|effects\/gradients)\//i;
function wantsMipmaps(relPath: string): boolean {
  const p = relPath.replace(/\\/g, "/");
  return /^textures\//i.test(p) && !NO_MIP_DIRS.test(p);
}

export interface IDdsLayout {
  format?: string;
  width: number;
  height: number;
  mips: number;
  /** octets de données (toutes les mipmaps, toutes les faces), si le format est connu */
  dataBytes?: number;
  headerSize: number;
  block?: number;
}

/** dimensions, format et taille des données d'une texture DDS ; undefined si illisible */
export function ddsLayout(head: Buffer): IDdsLayout | undefined {
  if (head.length < 128 || head.toString("latin1", 0, 4) !== "DDS ") return undefined;
  const height = head.readUInt32LE(12);
  const width = head.readUInt32LE(16);
  const mips = Math.max(1, head.readUInt32LE(28));
  const pfFlags = head.readUInt32LE(80);
  const fourCC = head.toString("latin1", 84, 88);
  const bitCount = head.readUInt32LE(88);
  const caps2 = head.readUInt32LE(112);
  if (width === 0 || height === 0) return undefined;
  let format: string | undefined;
  let bpp: number | undefined;
  let headerSize = 128;
  let faces = caps2 & DDSCAPS2_CUBEMAP ? 6 : 1;
  if (pfFlags & DDPF_FOURCC && fourCC === "DX10") {
    if (head.length < 148) return undefined;
    headerSize = 148;
    const known = DXGI[head.readUInt32LE(128)];
    format = known?.[0];
    bpp = known?.[1];
    const arraySize = Math.max(1, head.readUInt32LE(140));
    faces = arraySize * (head.readUInt32LE(136) & DX10_CUBE ? 6 : 1);
  } else if (pfFlags & DDPF_FOURCC) {
    format = FOURCC[fourCC];
  } else if (bitCount > 0) {
    format = `RGB${bitCount}`;
    bpp = bitCount;
  }
  const block = format !== undefined ? BLOCK_BYTES[format] : undefined;
  let dataBytes: number | undefined;
  if (block !== undefined || bpp !== undefined) {
    let data = 0;
    for (let i = 0; i < mips; i++) {
      const w = Math.max(1, width >> i);
      const h = Math.max(1, height >> i);
      data +=
        block !== undefined
          ? Math.max(1, Math.ceil(w / 4)) * Math.max(1, Math.ceil(h / 4)) * block
          : Math.ceil((w * h * bpp!) / 8);
    }
    dataBytes = data * faces;
  }
  return { format, width, height, mips, dataBytes, headerSize, block };
}

/** règles d'une texture DDS, d'après ses 148 premiers octets et sa taille */
export function checkDds(head: Buffer, fileSize: number, relPath: string): IFileIssue | undefined {
  const l = ddsLayout(head);
  if (l === undefined) return issue("ddsUnreadable");
  const { format, width, height, mips, dataBytes, headerSize, block } = l;
  if (format === undefined) return undefined;
  if (dataBytes !== undefined) {
    const expected = headerSize + dataBytes;
    if (fileSize < expected) {
      return issue("ddsTruncated", { format, width, height, mips, expected, actual: fileSize });
    }
  }
  if (block !== undefined && (width % 4 !== 0 || height % 4 !== 0)) {
    return issue("ddsNotMultipleOf4", { format, width, height });
  }
  if (mips === 1 && Math.max(width, height) >= 512 && wantsMipmaps(relPath)) {
    return issue("ddsNoMipmaps", { format, width, height });
  }
  return undefined;
}

const SKIN_BLOCKS = new Set([
  "NiSkinInstance",
  "BSDismemberSkinInstance",
  "NiSkinData",
  "NiSkinPartition",
]);

/** types de blocs d'un NIF Skyrim, lus après l'en-tête Bethesda ; undefined si coupé */
function blockTypes(head: Buffer, at: number): string[] | undefined {
  let p = at;
  // trois chaînes courtes : auteur, script de traitement, script d'export
  for (let i = 0; i < 3; i++) {
    if (p >= head.length) return undefined;
    p += 1 + head[p];
  }
  if (p + 2 > head.length) return undefined;
  const count = head.readUInt16LE(p);
  p += 2;
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    if (p + 4 > head.length) return undefined;
    const len = head.readUInt32LE(p);
    p += 4;
    if (p + len > head.length || len > 256) return undefined;
    out.push(head.toString("latin1", p, p + len));
    p += len;
  }
  return out;
}

/** règles d'un mesh NIF, d'après ses premiers octets */
export function checkNif(head: Buffer): IFileIssue | undefined {
  const nl = head.indexOf(0x0a);
  const line = nl > 0 ? head.toString("latin1", 0, nl) : "";
  if (!/^(Gamebryo File Format|NetImmerse File Format)/.test(line)) return issue("nifUnreadable");
  const version = /Version ([\d.]+)/.exec(line)?.[1];
  if (version !== "20.2.0.7") return undefined;
  // version (4), boutisme (1), version utilisateur (4), nombre de blocs (4), version Bethesda (4)
  const at = nl + 1;
  if (head.length < at + 17) return issue("nifUnreadable");
  const userVersion = head.readUInt32LE(at + 5);
  const bsVersion = head.readUInt32LE(at + 13);
  if (userVersion !== 12 || bsVersion >= 100) return undefined;
  // un mesh habillé (avec peau) au format LE fait planter Skyrim SE ; un mesh statique passe
  // en général, mais mieux vaut sa version SE
  const types = blockTypes(head, at + 17);
  if (types === undefined) return issue("nifLegacy", { bsVersion });
  const skinned = types.some((t) => SKIN_BLOCKS.has(t));
  return issue(skinned ? "nifLegacySkinned" : "nifLegacy", { bsVersion });
}

/** la règle qui s'applique à un fichier, s'il en a une */
export function checkFile(relPath: string, head: Buffer, size: number): IFileIssue | undefined {
  const lower = relPath.toLowerCase();
  if (lower.endsWith(".dds")) return checkDds(head, size, relPath);
  if (lower.endsWith(".nif")) return checkNif(head);
  return undefined;
}

export const CHECKED_EXT = /\.(dds|nif)$/i;
