/**
 * La confirmation affichée après « Nettoyer ». Vortex ne montre en toast que les notifications
 * de 5 s ou moins : au-delà, elle ne passait que par le magasin, sans toast ni cloche, et
 * disparaissait en 6 s sans que personne ne la voie.
 */
import type { TFunction } from "i18next";

/** Durée maximale d'un toast (voir ExtensionManager.canBeToast). */
export const TOAST_MAX_MS = 5000;

export interface ICleanNotice {
  type: "success";
  message: string;
  displayMS: number;
}

export function cleanedNotice(
  t: TFunction,
  name: string,
  report: { itm: number; udr: number },
): ICleanNotice {
  return {
    type: "success",
    message: t(
      "{{name}} cleaned: {{itm}} identical records removed, {{udr}} references restored. ⌘Z puts the original back.",
      { name, itm: report.itm, udr: report.udr },
    ),
    displayMS: TOAST_MAX_MS,
  };
}

/**
 * Rien à retirer : le dire, et expliquer l'écart quand LOOT conseillait le nettoyage
 * (`lootItm` : enregistrements que LOOT compte comme identiques, 0 si le plugin n'est pas signalé).
 * Toujours un toast, même avec plusieurs phrases.
 */
export function nothingToCleanNotice(
  t: TFunction,
  name: string,
  report: { keptParents: number; unverifiable: number },
  lootItm: number,
): { type: "info"; message: string; displayMS: number } {
  const parts = [
    lootItm > 0
      ? t(
          "LOOT counts {{count}} records identical to their masters in {{name}}, but mORTEX finds none it can remove safely. The file was not changed.",
          { count: lootItm, name },
        )
      : t("Nothing to clean in {{name}}.", { name }),
  ];
  if (report.keptParents > 0) {
    parts.push(
      t(
        "{{count}} identical records stay because changed records depend on them (characters, objects placed in a cell).",
        { count: report.keptParents },
      ),
    );
  }
  if (report.unverifiable > 0) {
    parts.push(
      t("{{count}} records cannot be checked against their masters and stay untouched.", {
        count: report.unverifiable,
      }),
    );
  }
  return { type: "info", message: parts.join(" "), displayMS: TOAST_MAX_MS };
}
