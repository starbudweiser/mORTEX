/**
 * Tables de textes des plugins localisés (Skyrim SE). Dans un plugin dont l'en-tête porte le
 * drapeau « localisé », un nom ou une description n'est pas le texte lui-même mais un numéro
 * dans les fichiers `Strings/<plugin>_<langue>.STRINGS`, `.DLSTRINGS` et `.ILSTRINGS`, libres
 * ou rangés dans une archive BSA. Chaque fichier a ses propres numéros : pour savoir si deux
 * versions d'un enregistrement disent la même chose, il faut comparer les textes, comme xEdit.
 */
import { access, readFile } from "node:fs/promises";
import path from "node:path";

import { readFromBsa } from "../../../extensions/ini_editor/bsaRead";

export type StringLookup = (id: number) => string | undefined;

/** Ce qu'il faut pour lire les textes d'un fichier : localisé ou non, et sa table. */
export interface IStringSource {
  localized: boolean;
  lookup?: StringLookup;
}

const FLAG_LOCALIZED = 0x80;

/** Champs localisés de Skyrim, d'après les définitions de xEdit (wbLString). */
const LSTRING_ANY = new Set(["FULL", "DESC"]);
const LSTRING_BY_TYPE: Record<string, Set<string>> = {
  ACTI: new Set(["RNAM"]),
  FLOR: new Set(["RNAM"]),
  BOOK: new Set(["CNAM"]),
  FACT: new Set(["MNAM", "FNAM"]),
  PERK: new Set(["EPF2"]),
  BPTD: new Set(["BPTN"]),
  MESG: new Set(["ITXT"]),
  INFO: new Set(["NAM1", "RNAM"]),
  MGEF: new Set(["DNAM"]),
  NPC_: new Set(["SHRT"]),
  QUST: new Set(["CNAM", "NNAM"]),
  REGN: new Set(["RDMP"]),
  WOOP: new Set(["TNAM"]),
};

export function isLString(recordType: string, subType: string): boolean {
  return LSTRING_ANY.has(subType) || LSTRING_BY_TYPE[recordType]?.has(subType) === true;
}

/** Texte d'un champ localisé, ou undefined si on ne sait pas le lire (comparaison brute alors). */
export function lstringText(source: IStringSource, data: Buffer): string | undefined {
  if (!source.localized) {
    const end = data.indexOf(0);
    return data.toString("latin1", 0, end < 0 ? data.length : end);
  }
  if (data.length !== 4) return undefined;
  const id = data.readUInt32LE(0);
  if (id === 0) return "";
  return source.lookup?.(id);
}

export function isLocalized(headerFlags: number): boolean {
  return (headerFlags & FLAG_LOCALIZED) !== 0;
}

/** Lit une table : nombre, taille des données, répertoire (numéro, position), puis les textes. */
export function parseStrings(buf: Buffer, withLength: boolean): Map<number, string> {
  const table = new Map<number, string>();
  if (buf.length < 8) return table;
  const count = buf.readUInt32LE(0);
  const base = 8 + count * 8;
  for (let i = 0; i < count; i++) {
    const id = buf.readUInt32LE(8 + i * 8);
    let at = base + buf.readUInt32LE(12 + i * 8);
    if (withLength) at += 4;
    const end = buf.indexOf(0, at);
    table.set(id, buf.toString("latin1", at, end < 0 ? buf.length : end));
  }
  return table;
}

const KINDS: Array<[string, boolean]> = [
  ["strings", false],
  ["dlstrings", true],
  ["ilstrings", true],
];
const LANGUAGES = [
  "english",
  "french",
  "german",
  "italian",
  "spanish",
  "polish",
  "russian",
  "japanese",
  "chinese",
];

async function exists(file: string): Promise<boolean> {
  return access(file).then(
    () => true,
    () => false,
  );
}

/** Le fichier de textes, libre dans Data/Strings ou dans une archive qui peut le porter. */
async function readTable(
  dataDir: string,
  plugin: string,
  language: string,
  kind: string,
): Promise<Buffer | undefined> {
  const base = plugin.replace(/\.[^.]+$/, "");
  const inner = `strings\\${base}_${language}.${kind}`.toLowerCase();
  const loose = path.join(dataDir, "Strings", `${base}_${language}.${kind}`);
  if (await exists(loose)) return readFile(loose);
  for (const archive of [`${base}.bsa`, "Skyrim - Interface.bsa"]) {
    const file = path.join(dataDir, archive);
    if (!(await exists(file))) continue;
    const data = await readFromBsa(file, inner).catch(() => undefined);
    if (data !== undefined) return data;
  }
  return undefined;
}

/**
 * Charge les tables d'un plugin dans la langue donnée (ou la première trouvée si `language`
 * est absent) ; rend la langue retenue pour lire les autres fichiers dans la même.
 */
export async function loadStrings(
  dataDir: string,
  plugin: string,
  language?: string,
): Promise<{ lookup: StringLookup; language: string } | undefined> {
  for (const lang of language !== undefined ? [language] : LANGUAGES) {
    const tables: Array<Map<number, string>> = [];
    for (const [kind, withLength] of KINDS) {
      const data = await readTable(dataDir, plugin, lang, kind);
      if (data !== undefined) tables.push(parseStrings(data, withLength));
    }
    if (tables.length === 0) continue;
    return {
      language: lang,
      lookup: (id) => {
        for (const table of tables) {
          const text = table.get(id);
          if (text !== undefined) return text;
        }
        return undefined;
      },
    };
  }
  return undefined;
}
