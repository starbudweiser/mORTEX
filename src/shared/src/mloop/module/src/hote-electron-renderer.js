// Hôte Electron, PARTIE 3 sur 3 : renderer. Construit l'objet « hôte » attendu par core.js à partir de window.mortexRetours.
//
//   import { creerModule } from "./core.js";
//   import { monterModule } from "./ui.js";
//   import { creerHoteElectron } from "./hote-electron-renderer.js";
//
//   const hote = creerHoteElectron({
//     infoRenderer: () => ({ page: pageAffichee(), langue: i18n.language }),      // ce que seul le renderer sait
//     supportBundle: async () => { …prepareSupportBundle… → { name, data } },      // voir DESCRIPTION.md
//   });
//   const core = creerModule({ host: hote, config });
//   const mod = monterModule({ core, stockage: hote.storage, langue, versionApp, onChange: () => pont.definirActif(mod.estDisponible()) });
//   pont.surOuvrir(() => mod.basculer());
import { NOM_PONT } from "./hote-electron-canaux.js";

export function creerHoteElectron({
  pont = globalThis[NOM_PONT],
  infoRenderer,
  supportBundle,
} = {}) {
  if (!pont)
    throw new Error(`window.${NOM_PONT} est absent : le préload n'expose pas le pont des retours`);
  const lot = supportBundle ?? (pont.lotSupport ? () => pont.lotSupport() : null);
  return {
    // Le stockage rend `undefined` pour une clé absente (core.js fait `?? null` ou `?? []`).
    storage: {
      get: async (k) => (await pont.stockage.get(k)) ?? undefined,
      set: (k, v) => pont.stockage.set(k, v),
      remove: (k) => pont.stockage.remove(k),
    },
    // Version, système et zoom viennent du processus principal ; page et langue, du renderer (elles l'emportent).
    appInfo: async () => ({ ...(await pont.appInfo()), ...((await infoRenderer?.()) ?? {}) }),
    capturePage: () => pont.capturer(),
    resoudrePow: (defi) => pont.resoudrePow(defi), // node:crypto dans le processus principal
    ...(lot ? { supportBundle: lot } : {}),
  };
}
