/**
 * Effet de bord à importer en premier dans main.ts : le dossier de données de mORTEX doit être fixé
 * avant tout accès (verrou d'instance unique, état, journaux).
 */
import { app } from "electron";

import { migrateDataDir } from "./migrateDataDir";

if (process.platform === "darwin" && app.isPackaged && process.env.VORTEX_E2E !== "1") {
  app.setPath("userData", migrateDataDir(app.getPath("appData")));
}
