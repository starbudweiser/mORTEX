// Hôte Electron, PARTIE 2 sur 3 : préload. Expose `window.mortexRetours`, un pont étroit vers le processus principal.
// Aucune logique ici : chaque méthode est un appel IPC nommé. Le renderer n'a jamais accès à ipcRenderer.
import { CANAL, NOM_PONT } from "./hote-electron-canaux.js";

/**
 * À appeler une fois dans le préload de la fenêtre principale : exposerRetours({ contextBridge, ipcRenderer }).
 * `exposer(nom, api)` remplace contextBridge.exposeInMainWorld si l'appli a sa propre façon d'exposer (mORTEX : expose(key, value)).
 */
export function exposerRetours({ contextBridge, ipcRenderer, exposer }) {
  const pont = {
    capturer: () => ipcRenderer.invoke(CANAL.capturer),
    stockage: {
      get: (k) => ipcRenderer.invoke(CANAL.get, k),
      set: (k, v) => ipcRenderer.invoke(CANAL.set, k, v),
      remove: (k) => ipcRenderer.invoke(CANAL.remove, k),
    },
    appInfo: () => ipcRenderer.invoke(CANAL.appInfo),
    lotSupport: () => ipcRenderer.invoke(CANAL.lotSupport),
    resoudrePow: (d) =>
      ipcRenderer.invoke(CANAL.pow, { seed: d?.seed, iid: d?.iid, bits: d?.bits }),
    /** Dit au menu si le module est utilisable (élément activé ou non). */
    definirActif: (v) => ipcRenderer.invoke(CANAL.actif, !!v),
    /** Le raccourci de menu a été pressé. Retourne la fonction qui désabonne. */
    surOuvrir: (rappel) => {
      const ecouteur = () => rappel();
      ipcRenderer.on(CANAL.ouvrir, ecouteur);
      return () => ipcRenderer.removeListener(CANAL.ouvrir, ecouteur);
    },
  };
  if (exposer) exposer(NOM_PONT, pont);
  else contextBridge.exposeInMainWorld(NOM_PONT, pont);
  return pont;
}
