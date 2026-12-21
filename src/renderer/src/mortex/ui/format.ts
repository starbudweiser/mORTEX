/** Formats de la maquette : « 18,4 Go », « 22 Mo/s », « il y a 2 h », « aujourd'hui, 09:41 », « Quatre ». */
import type { TFunction } from "i18next";

const lang = () => globalThis.document?.documentElement?.lang?.slice(0, 2) || "en";

const UNITS: Record<string, string[]> = {
  fr: ["o", "Ko", "Mo", "Go", "To"],
  default: ["B", "KB", "MB", "GB", "TB"],
};

/** 1 décimale au-delà du Mo (« 18,4 Go »), aucune en dessous (« 184 Mo »). */
export function size(bytes: number): string {
  let i = 0;
  let value = bytes;
  while (value >= 1024 && i < 4) {
    value /= 1024;
    i++;
  }
  const units = UNITS[lang()] ?? UNITS.default;
  const digits = i >= 3 && value < 100 ? 1 : 0;
  return `${new Intl.NumberFormat(lang(), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value)} ${units[i]}`;
}

export const speed = (bytesPerSecond: number) => `${size(bytesPerSecond)}/s`;

export const count = (n: number) => new Intl.NumberFormat(lang()).format(n);

/** « il y a 4 min », « il y a 2 h », « il y a 3 jours » */
export function ago(timestamp: number, t: TFunction): string {
  const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return t("just now");
  if (minutes < 60) return t("{{count}} min ago", { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t("{{count}} h ago", { count: hours });
  const days = Math.round(hours / 24);
  if (days < 7) return t("{{count}} days ago", { count: days });
  const weeks = Math.round(days / 7);
  return t("{{count}} weeks ago", { count: weeks });
}

/** « aujourd'hui », « hier », « il y a 3 jours », « il y a 2 semaines ». */
export function dayAgo(timestamp: number, t: TFunction): string {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (timestamp >= start.getTime()) return t("today");
  const days = Math.ceil((start.getTime() - timestamp) / 86_400_000);
  if (days <= 1) return t("yesterday");
  if (days < 7) return t("{{count}} days ago", { count: days });
  return t("{{count}} weeks ago", { count: Math.round(days / 7) });
}

/** « aujourd'hui, 09:41 », « hier, 21:07 », sinon la date courte. */
export function dayTime(timestamp: number, t: TFunction): string {
  const date = new Date(timestamp);
  const time = date.toLocaleTimeString(lang(), { hour: "2-digit", minute: "2-digit" });
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (timestamp >= start.getTime()) return t("today, {{time}}", { time });
  if (timestamp >= start.getTime() - 86_400_000) return t("yesterday, {{time}}", { time });
  return `${date.toLocaleDateString(lang(), { day: "numeric", month: "short" })}, ${time}`;
}

const WORDS: Record<string, string[]> = {
  fr: ["Zéro", "Une", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix"],
  en: ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"],
  es: ["Cero", "Una", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve", "Diez"],
  it: ["Zero", "Una", "Due", "Tre", "Quattro", "Cinque", "Sei", "Sette", "Otto", "Nove", "Dieci"],
};

// Au masculin (« un problème », « un plugin ») : « Une » deviendrait une faute d'accord.
const WORDS_MASCULINE: Record<string, string[]> = {
  fr: ["Aucun", "Un"],
  es: ["Ningún", "Un"],
  it: ["Nessun", "Un"],
};

/**
 * Le nombre en toutes lettres en tête de phrase (« Quatre vérifications… ») jusqu'à dix.
 * `gender` accorde « un » : féminin par défaut (« Une vérification »), « m » pour un nom masculin
 * (« Un problème », « Un plugin »). Hors français, espagnol et italien, le genre ne change rien.
 */
export function numberWord(n: number, gender: "f" | "m" = "f"): string {
  const words = WORDS[lang()] ?? WORDS.en;
  const masculine = gender === "m" ? WORDS_MASCULINE[lang()]?.[n] : undefined;
  if (masculine !== undefined) return masculine;
  return n >= 0 && n < words.length ? words[n] : count(n);
}

/**
 * Nom lisible d'une archive sans fiche de mod : le nom et la version tirés du nom de fichier
 * Nexus (« Nom-1234-1-2-1700000000.7z ») ou d'une liste (« Nom 1234 5 2026-11-04T13-49Z hash.7z »),
 * tirets bas changés en espaces. Un nom qui ne suit aucun de ces formats est rendu sans son
 * extension.
 */
export function archiveName(fileName: string): string {
  const base = fileName.replace(/\.(7z|zip|rar|tar|gz|fomod|omod|bsa|ba2|esp|esm|esl)$/i, "");
  const tidy = (name: string) =>
    name
      .replace(/_/g, " ")
      .replace(/\s+/g, " ")
      .replace(/^[\s\-–.]+|[\s\-–]+$/g, "");
  const withVersion = (name: string, version: string) => {
    const clean = tidy(name);
    return version === "" || clean.endsWith(version) ? clean : `${clean} ${version}`;
  };
  // liste (Wabbajack, collections) : nom, identifiant du mod, fichier, date ISO, empreinte
  const list = /^(.+?) (\d{3,}) (\S+) \d{4}-\d{2}-\d{2}T\d{2}-\d{2}Z \w+$/.exec(base);
  if (list !== null) return tidy(list[1]);
  // Nexus : nom-idDuMod-version-horodatage, ou sans horodatage
  const nexus =
    /^(.+?)-(\d{2,})-(\d[\dA-Za-z]*(?:-[\dA-Za-z]+)*)-(\d{5,11})$/.exec(base) ??
    /^(.+?)-(\d{2,})-(\d[\dA-Za-z]*(?:-[\dA-Za-z]+)*)$/.exec(base);
  if (nexus !== null) return withVersion(nexus[1], nexus[3].replace(/-/g, "."));
  return tidy(base) || fileName;
}
