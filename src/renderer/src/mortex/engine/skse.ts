/**
 * Plugins SKSE : lit chaque DLL de Data/SKSE/Plugins comme SKSE le fait au lancement du jeu et
 * dit lesquelles ne se chargeront pas, et pourquoi. Les règles suivent le code de SKSE64
 * (PluginManager::CheckPluginCompatibility, https://github.com/ianpatt/skse64) ; la version du
 * jeu et celle de SKSE viennent des ressources de version de SkyrimSE.exe et de skse64_*.dll.
 * Rien n'est chargé ni exécuté : les fichiers sont lus comme des données.
 */
import { open, readdir, stat } from "node:fs/promises";
import path from "node:path";

/** Version de l'exécutable empaquetée comme SKSE : major<<24 | minor<<16 | build<<4 | sub */
export const packVersion = (v: number[]): number =>
  (((v[0] & 0xff) << 24) | ((v[1] & 0xff) << 16) | ((v[2] & 0xfff) << 4) | (v[3] & 0xf)) >>> 0;

export const unpackVersion = (packed: number): string =>
  `${(packed >>> 24) & 0xff}.${(packed >>> 16) & 0xff}.${(packed >>> 4) & 0xfff}`;

const V_1_6_629 = packVersion([1, 6, 629, 0]);
const V_1_6_0 = packVersion([1, 6, 0, 0]);
const V_1_7_0 = packVersion([1, 7, 0, 0]);

// SKSEPluginVersionData (skse64/PluginAPI.h)
const IND_ADDRESS_LIBRARY = 1 << 0;
const IND_SIGNATURES = 1 << 1;
const IND_STRUCTS_POST_629 = 1 << 2;
const IND_KNOWN = IND_ADDRESS_LIBRARY | IND_SIGNATURES | IND_STRUCTS_POST_629;
const INDEX_NO_STRUCT_USE = 1 << 0;
const INDEX_ADDRESS_LIBRARY_V5 = 1 << 1;
const VERSION_DATA_SIZE = 848;
// date de compilation au-delà de laquelle SKSE 2.3 exige le drapeau AddressLibraryV5
const ADDRESS_LIBRARY_V5_CUTOFF = 1748217600;

export interface IPeInfo {
  is64: boolean;
  timeDateStamp: number;
  exports: Set<string>;
  /** structure SKSEPluginVersionData, si la DLL l'exporte */
  versionData?: {
    dataVersion: number;
    pluginVersion: number;
    name: string;
    author: string;
    versionIndependenceEx: number;
    versionIndependence: number;
    compatibleVersions: number[];
    seVersionRequired: number;
  };
  /** FileVersion de la ressource de version (VS_FIXEDFILEINFO) */
  fileVersion?: number[];
}

const cString = (buf: Buffer, start: number, max: number): string => {
  const end = buf.indexOf(0, start);
  return buf.toString("latin1", start, end === -1 || end > start + max ? start + max : end);
};

/** Lit les en-têtes PE d'un fichier : architecture, exports, structure de version SKSE. */
export function parsePe(buf: Buffer): IPeInfo | undefined {
  if (buf.length < 0x40 || buf.readUInt16LE(0) !== 0x5a4d) return undefined;
  const pe = buf.readUInt32LE(0x3c);
  if (pe + 24 > buf.length || buf.readUInt32LE(pe) !== 0x00004550) return undefined;
  const machine = buf.readUInt16LE(pe + 4);
  const sectionCount = buf.readUInt16LE(pe + 6);
  const timeDateStamp = buf.readUInt32LE(pe + 8);
  const optSize = buf.readUInt16LE(pe + 20);
  const opt = pe + 24;
  const magic = buf.readUInt16LE(opt);
  const is64 = machine === 0x8664 && magic === 0x20b;
  const dirBase = opt + (magic === 0x20b ? 112 : 96);
  const sections: Array<{ va: number; size: number; raw: number; rawSize: number }> = [];
  const secBase = opt + optSize;
  for (let i = 0; i < sectionCount; i++) {
    const s = secBase + i * 40;
    if (s + 40 > buf.length) break;
    sections.push({
      size: buf.readUInt32LE(s + 8),
      va: buf.readUInt32LE(s + 12),
      rawSize: buf.readUInt32LE(s + 16),
      raw: buf.readUInt32LE(s + 20),
    });
  }
  const toOffset = (rva: number): number | undefined => {
    for (const s of sections) {
      if (rva >= s.va && rva < s.va + Math.max(s.size, s.rawSize)) {
        const off = rva - s.va + s.raw;
        return off < buf.length ? off : undefined;
      }
    }
    return undefined;
  };

  const info: IPeInfo = { is64, timeDateStamp, exports: new Set() };

  // table des exports (répertoire 0)
  const exportRva = dirBase + 8 <= buf.length ? buf.readUInt32LE(dirBase) : 0;
  const exp = exportRva !== 0 ? toOffset(exportRva) : undefined;
  if (exp !== undefined && exp + 40 <= buf.length) {
    const nameCount = buf.readUInt32LE(exp + 24);
    const funcs = toOffset(buf.readUInt32LE(exp + 28));
    const names = toOffset(buf.readUInt32LE(exp + 32));
    const ordinals = toOffset(buf.readUInt32LE(exp + 36));
    if (funcs !== undefined && names !== undefined && ordinals !== undefined) {
      for (let i = 0; i < Math.min(nameCount, 100_000); i++) {
        const nameOff = toOffset(buf.readUInt32LE(names + i * 4));
        if (nameOff === undefined) continue;
        const name = cString(buf, nameOff, 256);
        info.exports.add(name);
        if (name === "SKSEPlugin_Version") {
          const ordinal = buf.readUInt16LE(ordinals + i * 2);
          const data = toOffset(buf.readUInt32LE(funcs + ordinal * 4));
          if (data !== undefined && data + VERSION_DATA_SIZE <= buf.length) {
            const compatibleVersions: number[] = [];
            for (let k = 0; k < 16; k++) {
              const v = buf.readUInt32LE(data + 780 + k * 4);
              if (v === 0) break;
              compatibleVersions.push(v);
            }
            info.versionData = {
              dataVersion: buf.readUInt32LE(data),
              pluginVersion: buf.readUInt32LE(data + 4),
              name: cString(buf, data + 8, 256),
              author: cString(buf, data + 264, 256),
              versionIndependenceEx: buf.readUInt32LE(data + 772),
              versionIndependence: buf.readUInt32LE(data + 776),
              compatibleVersions,
              seVersionRequired: buf.readUInt32LE(data + 844),
            };
          }
        }
      }
    }
  }

  // VS_FIXEDFILEINFO : signature 0xFEEF04BD, puis FileVersionMS / FileVersionLS
  const sig = Buffer.from([0xbd, 0x04, 0xef, 0xfe]);
  const at = buf.lastIndexOf(sig);
  if (at !== -1 && at + 16 <= buf.length) {
    const ms = buf.readUInt32LE(at + 8);
    const ls = buf.readUInt32LE(at + 12);
    info.fileVersion = [ms >>> 16, ms & 0xffff, ls >>> 16, ls & 0xffff];
  }
  return info;
}

export async function readPe(file: string): Promise<IPeInfo | undefined> {
  const handle = await open(file, "r");
  try {
    const { size } = await handle.stat();
    // les DLL SKSE font rarement plus de quelques dizaines de Mo ; au-delà, on renonce
    if (size > 256 * 1024 * 1024) return undefined;
    const buf = Buffer.alloc(size);
    await handle.read(buf, 0, size, 0);
    return parsePe(buf);
  } finally {
    await handle.close();
  }
}

export type SkseReason =
  | "legacy32"
  | "noVersionData"
  | "aeOnly"
  | "badData"
  | "unknownMethod"
  | "addressLibraryMissing"
  | "addressLibraryV5"
  | "pre629"
  | "versionList"
  | "newerSkse"
  | "unreadable";

export interface ISksePlugin {
  file: string;
  name?: string;
  author?: string;
  version?: string;
  loads: boolean;
  reason?: SkseReason;
  /** versions du jeu prises en charge, pour reason = versionList */
  supports?: string[];
  /** version de SKSE demandée, pour reason = newerSkse */
  needs?: string;
  /** DLL d'appoint posée là par un mod (pas un plugin SKSE) : SKSE l'ignore sans dommage */
  helper?: boolean;
}

export interface ISkseReport {
  game?: string;
  skse?: string;
  addressLibrary: boolean;
  plugins: ISksePlugin[];
}

const pluginVersionLabel = (v: number): string =>
  v > 0xffffff ? unpackVersion(v).replace(/\.0$/, "") : String(v);

/** Règles de SKSE pour une DLL, sur un jeu et une version de SKSE donnés. */
export function judge(
  file: string,
  pe: IPeInfo | undefined,
  runtime: number,
  skse: number | undefined,
  addressLibrary: boolean,
): ISksePlugin {
  if (pe === undefined) return { file, loads: false, reason: "unreadable" };
  if (!pe.is64) return { file, loads: false, reason: "legacy32" };
  const data = pe.versionData;
  const isPlugin =
    data !== undefined || pe.exports.has("SKSEPlugin_Query") || pe.exports.has("SKSEPlugin_Load");
  if (!isPlugin) return { file, loads: true, helper: true };

  // Skyrim 1.5.97 et avant : SKSE 2.0 interroge SKSEPlugin_Query, le code décide au chargement
  if (runtime < V_1_6_0) {
    if (pe.exports.has("SKSEPlugin_Query")) {
      return { file, name: data?.name, author: data?.author, loads: true };
    }
    return {
      file,
      name: data?.name,
      author: data?.author,
      loads: false,
      reason: data !== undefined ? "aeOnly" : "noVersionData",
    };
  }

  if (data === undefined) return { file, loads: false, reason: "noVersionData" };
  const base = {
    file,
    name: data.name || undefined,
    author: data.author || undefined,
    version: data.pluginVersion ? pluginVersionLabel(data.pluginVersion) : undefined,
  };
  if (data.dataVersion === 0 || data.name === "")
    return { ...base, loads: false, reason: "badData" };
  if ((data.versionIndependence & ~IND_KNOWN) !== 0) {
    return { ...base, loads: false, reason: "unknownMethod" };
  }

  let independent = (data.versionIndependence & (IND_ADDRESS_LIBRARY | IND_SIGNATURES)) !== 0;
  let listReason: SkseReason = "versionList";
  if ((data.versionIndependence & IND_ADDRESS_LIBRARY) !== 0) {
    if (!addressLibrary) return { ...base, loads: false, reason: "addressLibraryMissing" };
    // SKSE 2.3 (Skyrim 1.7) : nouvelle Address Library, drapeau V5 exigé des DLL récentes
    if (
      runtime >= V_1_7_0 &&
      (data.versionIndependenceEx & INDEX_ADDRESS_LIBRARY_V5) === 0 &&
      pe.timeDateStamp >= 520128000 &&
      pe.timeDateStamp < ADDRESS_LIBRARY_V5_CUTOFF
    ) {
      listReason = "addressLibraryV5";
      independent = false;
    }
  }
  if (
    independent &&
    runtime >= V_1_6_629 &&
    (data.versionIndependence & IND_STRUCTS_POST_629) === 0 &&
    (data.versionIndependenceEx & INDEX_NO_STRUCT_USE) === 0
  ) {
    return { ...base, loads: false, reason: "pre629" };
  }
  if (!independent && !data.compatibleVersions.includes(runtime)) {
    return {
      ...base,
      loads: false,
      reason: listReason,
      supports: data.compatibleVersions.map(unpackVersion),
    };
  }
  if (skse !== undefined && data.seVersionRequired > skse) {
    return {
      ...base,
      loads: false,
      reason: "newerSkse",
      needs: unpackVersion(data.seVersionRequired),
    };
  }
  return { ...base, loads: true };
}

const exists = (p: string) =>
  stat(p).then(
    () => true,
    () => false,
  );

export interface ISkseRuntime {
  /** version du jeu, 4 nombres */
  gameVersion?: number[];
  /** version du jeu compactée, 0 si inconnue */
  runtime: number;
  /** version de SKSE, 4 nombres */
  skse?: number[];
  addressLibrary: boolean;
}

/** Version du jeu, de SKSE et présence de l'Address Library, lues dans le dossier du jeu. */
export async function readSkseRuntime(gamePath: string): Promise<ISkseRuntime> {
  const exe = await readPe(path.join(gamePath, "SkyrimSE.exe")).catch(() => undefined);
  const gameVersion = exe?.fileVersion;
  const names = await readdir(gamePath).catch(() => [] as string[]);
  const skseDll = names.find((n) => /^skse64_\d+_\d+_\d+\.dll$/i.test(n));
  const sksePe = skseDll
    ? await readPe(path.join(gamePath, skseDll)).catch(() => undefined)
    : undefined;
  // la ressource de version de SKSE s'écrit 0.2.2.6 pour SKSE 2.2.6
  const skseRaw = sksePe?.fileVersion;
  const skse = skseRaw !== undefined && skseRaw[0] === 0 ? [...skseRaw.slice(1), 0] : skseRaw;
  const pluginDir = path.join(gamePath, "Data", "SKSE", "Plugins");
  const runtime = gameVersion !== undefined ? packVersion(gameVersion) : 0;
  const addressLibrary =
    gameVersion !== undefined &&
    ((await exists(
      path.join(
        pluginDir,
        `versionlib-${gameVersion[0]}-${gameVersion[1]}-${gameVersion[2]}-0.bin`,
      ),
    )) ||
      (runtime < V_1_6_0 &&
        (await exists(
          path.join(
            pluginDir,
            `version-${gameVersion[0]}-${gameVersion[1]}-${gameVersion[2]}-0.bin`,
          ),
        ))));
  return { gameVersion, runtime, skse, addressLibrary };
}

/** Juge une DLL selon les règles de SKSE pour ce jeu ; tout passe si la version du jeu est inconnue. */
export function judgeFor(file: string, pe: IPeInfo | undefined, rt: ISkseRuntime): ISksePlugin {
  return rt.gameVersion === undefined
    ? { file, loads: true }
    : judge(
        file,
        pe,
        rt.runtime,
        rt.skse !== undefined ? packVersion(rt.skse) : undefined,
        rt.addressLibrary,
      );
}

/** Analyse le dossier du jeu : version du jeu, de SKSE, Address Library, chaque DLL SKSE. */
export async function checkSksePlugins(gamePath: string): Promise<ISkseReport> {
  const rt = await readSkseRuntime(gamePath);
  const { gameVersion, skse, addressLibrary } = rt;
  const pluginDir = path.join(gamePath, "Data", "SKSE", "Plugins");
  const files = (await readdir(pluginDir).catch(() => [] as string[]))
    .filter((n) => /\.dll$/i.test(n))
    .sort((a, b) => a.localeCompare(b));
  const plugins: ISksePlugin[] = [];
  for (const file of files) {
    const pe = await readPe(path.join(pluginDir, file)).catch(() => undefined);
    plugins.push(judgeFor(file, pe, rt));
  }
  return {
    game: gameVersion?.slice(0, 3).join("."),
    skse: skse?.slice(0, 3).join("."),
    addressLibrary,
    plugins,
  };
}
