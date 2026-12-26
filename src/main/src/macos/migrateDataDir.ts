import { existsSync, lstatSync, renameSync, symlinkSync } from "node:fs";
import path from "node:path";

export const DATA_DIR_NAME = "mORTEX";
const LEGACY_DIR_NAME = "Vortex";

/**
 * Renomme le dossier de données hérité de Vortex en « mORTEX » et laisse un lien à l'ancien
 * emplacement (chemins absolus déjà enregistrés, anciennes versions, retour en arrière).
 * Rien n'est fusionné ni écrasé : si les deux dossiers existent, ou si le renommage échoue, on
 * reste sur l'ancien.
 * @returns le dossier de données à utiliser
 */
export function migrateDataDir(appData: string): string {
  const legacy = path.join(appData, LEGACY_DIR_NAME);
  const target = path.join(appData, DATA_DIR_NAME);
  const legacyStat = lstatSync(legacy, { throwIfNoEntry: false });
  if (legacyStat === undefined || legacyStat.isSymbolicLink()) return target;
  if (existsSync(target)) return legacy;
  try {
    renameSync(legacy, target);
  } catch {
    return legacy;
  }
  try {
    symlinkSync(target, legacy);
  } catch {
    // sans le lien, les données sont tout de même à leur nouvelle place
  }
  return target;
}
