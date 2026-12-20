// Noms des canaux IPC et clés de stockage partagés par les trois parties de l'hôte Electron
// (processus principal, préload, renderer). Aucune dépendance : importable partout, y compris dans un préload sandboxé.

export const CANAL = Object.freeze({
  capturer: "mloop:capturer",
  get: "mloop:stockage:get",
  set: "mloop:stockage:set",
  remove: "mloop:stockage:remove",
  appInfo: "mloop:app-info",
  lotSupport: "mloop:lot-support",
  pow: "mloop:pow",
  actif: "mloop:actif",
  ouvrir: "mloop:ouvrir", // principal → renderer : le raccourci de menu a été pressé
});

/** Les seules clés que le renderer peut lire et écrire (core.js : identite, envoyes, distant_coupe ; ui.js : actif, lus). */
export const CLES_STOCKAGE = Object.freeze([
  "identite",
  "envoyes",
  "distant_coupe",
  "actif",
  "lus",
]);
/** Rangées chiffrées par safeStorage (clés privées de l'installation). */
export const CLES_SECRETES = Object.freeze(["identite"]);

export const ACCELERATEUR = "CmdOrCtrl+Shift+B";
export const NOM_PONT = "mortexRetours"; // window.mortexRetours
