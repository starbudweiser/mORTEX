import { createHash } from "node:crypto";
import fsp from "node:fs/promises";
import os from "node:os";
// Hôte Electron, PARTIE 1 sur 3 : processus principal.
//   · capture la page (webContents.capturePage → PNG) ;
//   · range l'identité de l'installation chiffrée par safeStorage (le trousseau du système), le reste en JSON, dans userData/mloop ;
//   · répond à « appInfo » (version, système, zoom) et complète avec un crochet de l'appli ;
//   · fournit le lot de support par un crochet (facultatif : dans mORTEX, prepareSupportBundle vit côté renderer, voir DESCRIPTION.md) ;
//   · résout la preuve de travail avec node:crypto (bien plus vite que WebCrypto dans le renderer) ;
//   · propose l'élément de menu « Envoyer un retour » (CmdOrCtrl+Shift+B) qui envoie `mloop:ouvrir` au renderer.
//
// Rien ici n'importe « electron » : l'appli passe son objet `electron` (ipcMain, app, safeStorage, Menu), ce qui rend le code
// essayable sans Electron (voir test/hote-electron.test.mjs) ; l'exécution réelle est essayée par dev/tools/essai-electron.sh.
import path from "node:path";

import { resoudrePow } from "../../commun/pow.js";
import { CANAL, CLES_STOCKAGE, CLES_SECRETES, ACCELERATEUR } from "./hote-electron-canaux.js";

const MARQUE_CHIFFRE = 0x45; // « E » : contenu chiffré par safeStorage
const MARQUE_CLAIR = 0x50; // « P » : trousseau indisponible, contenu en clair (fichier en 0600)
const TAILLE_MAX_VALEUR = 8 * 1024 * 1024; // une valeur rangée (la liste des retours envoyés reste très en dessous)

/** « macOS 15.1 (arm64) », « Windows 10.0.26100 (x64) », « Linux 6.8.0 (x64) ». */
export function nomSysteme({
  platform = process.platform,
  arch = process.arch,
  versionSysteme,
  release = os.release(),
} = {}) {
  if (platform === "darwin") return `macOS ${versionSysteme ?? release} (${arch})`;
  if (platform === "win32") return `Windows ${versionSysteme ?? release} (${arch})`;
  return `${platform === "linux" ? "Linux" : platform} ${release} (${arch})`;
}

/**
 * Stockage de l'installation : un fichier par clé dans `dossier`, écritures atomiques et en série, clés secrètes chiffrées.
 * Effacer une clé l'écrase par `null` (un « retrait » qui détruit aussi le contenu chiffré) : le module ne supprime aucun fichier.
 */
export function creerMagasin({ dossier, safeStorage, fs = fsp, journal = () => {} }) {
  const secretes = new Set(CLES_SECRETES);
  const fichier = (k) => path.join(dossier, secretes.has(k) ? `${k}.bin` : `${k}.json`);
  let file = Promise.resolve(); // une seule écriture à la fois : pas de fichier à moitié écrit si deux set se croisent
  const enSerie = (fn) => (file = file.then(fn, fn));

  async function ecrire(f, contenu) {
    await fs.mkdir(dossier, { recursive: true, mode: 0o700 });
    const tmp = `${f}.${process.pid}.tmp`;
    await fs.writeFile(tmp, contenu, { mode: 0o600 });
    await fs.rename(tmp, f);
  }
  // Electron 45 déclare les méthodes synchrones de safeStorage obsolètes : on prend les asynchrones quand elles existent.
  const disponible = async () =>
    safeStorage.isAsyncEncryptionAvailable
      ? safeStorage.isAsyncEncryptionAvailable()
      : safeStorage.isEncryptionAvailable();
  const chiffrer = async (texte) =>
    safeStorage.encryptStringAsync
      ? safeStorage.encryptStringAsync(texte)
      : safeStorage.encryptString(texte);
  const dechiffrer = async (octets) => {
    if (!safeStorage.decryptStringAsync) return { result: safeStorage.decryptString(octets) };
    const r = await safeStorage.decryptStringAsync(octets);
    return typeof r === "string" ? { result: r } : r;
  };
  async function ranger(k, json) {
    if (!secretes.has(k)) return ecrire(fichier(k), json);
    if (await disponible())
      return ecrire(
        fichier(k),
        Buffer.concat([Buffer.from([MARQUE_CHIFFRE]), await chiffrer(json)]),
      );
    journal("warn", "mloop : trousseau indisponible, identité rangée en clair (fichier privé)");
    return ecrire(
      fichier(k),
      Buffer.concat([Buffer.from([MARQUE_CLAIR]), Buffer.from(json, "utf8")]),
    );
  }

  return {
    async get(k) {
      let buf;
      try {
        buf = await fs.readFile(fichier(k));
      } catch {
        return undefined;
      }
      try {
        let valeur;
        if (!secretes.has(k)) valeur = JSON.parse(buf.toString("utf8"));
        else if (buf[0] === MARQUE_CHIFFRE) {
          const r = await dechiffrer(buf.subarray(1));
          valeur = JSON.parse(r.result);
          if (r.shouldReEncrypt) await enSerie(() => ranger(k, r.result)); // la clé du trousseau a changé : on range à nouveau avec la clé actuelle
        } else if (buf[0] === MARQUE_CLAIR) valeur = JSON.parse(buf.subarray(1).toString("utf8"));
        return valeur ?? undefined; // null = clé effacée
      } catch (e) {
        // Trousseau changé ou fichier abîmé : l'installation repart avec une identité neuve plutôt que de bloquer le module.
        journal("warn", "mloop : valeur illisible, ignorée", {
          cle: k,
          raison: String(e?.message ?? e),
        });
        return undefined;
      }
    },
    set(k, valeur) {
      const json = valeur === undefined ? "null" : JSON.stringify(valeur);
      if (json.length > TAILLE_MAX_VALEUR) throw new Error("valeur trop grosse");
      return enSerie(() => ranger(k, json));
    },
    remove(k) {
      return enSerie(() => ranger(k, "null"));
    },
  };
}

/**
 * Installe les gestionnaires IPC.
 * @param {object} o
 * @param {object} o.electron          { ipcMain, app, safeStorage, Menu? }
 * @param {() => import("electron").BrowserWindow | null} o.getFenetre   la fenêtre principale
 * @param {() => Promise<object>} [o.appInfo]       compléments (page, langue…) si le processus principal les connaît
 * @param {() => Promise<{name: string, data: Uint8Array} | null>} [o.lotSupport]   crochet du lot de support (voir DESCRIPTION.md)
 * @param {string} [o.dossier]         défaut : userData/mloop
 * @returns {{ elementDeMenu(opts?): object, ouvrir(): void, desinstaller(): void }}
 */
export function installerRetours({
  electron,
  getFenetre,
  appInfo,
  lotSupport,
  dossier,
  menuId = "mloop-ouvrir",
  journal,
} = {}) {
  const { ipcMain, app, safeStorage } = electron;
  const magasin = creerMagasin({
    dossier: dossier ?? path.join(app.getPath("userData"), "mloop"),
    safeStorage,
    journal,
  });
  const fenetre = () => {
    const w = getFenetre?.();
    return w && !w.isDestroyed?.() ? w : null;
  };

  /** Seule la page principale de la fenêtre principale (pas un iframe, pas un <webview>) peut appeler. */
  const controler = (e) => {
    const w = fenetre();
    if (
      !w ||
      e.sender !== w.webContents ||
      (e.senderFrame && w.webContents.mainFrame && e.senderFrame !== w.webContents.mainFrame)
    )
      throw new Error("mloop : appelant refusé");
  };
  const cle = (k) => {
    if (!CLES_STOCKAGE.includes(k)) throw new Error("mloop : clé inconnue");
    return k;
  };
  const gerer = (canal, fn) =>
    ipcMain.handle(canal, async (e, ...args) => {
      controler(e);
      return fn(e, ...args);
    });

  gerer(CANAL.capturer, async () => {
    const image = await fenetre().webContents.capturePage();
    if (!image || image.isEmpty?.()) throw new Error("capture vide");
    return new Uint8Array(image.toPNG());
  });
  gerer(CANAL.get, (_e, k) => magasin.get(cle(k)));
  gerer(CANAL.set, (_e, k, v) => magasin.set(cle(k), v));
  gerer(CANAL.remove, (_e, k) => magasin.remove(cle(k)));

  gerer(CANAL.appInfo, async () => {
    const w = fenetre();
    const base = {
      version: app.getVersion(),
      systeme: nomSysteme({ versionSysteme: process.getSystemVersion?.() }),
      zoom: w ? `${Math.round(w.webContents.getZoomFactor() * 100)} %` : undefined,
    };
    return { ...base, ...((await appInfo?.()) ?? {}) };
  });

  gerer(CANAL.lotSupport, async () => {
    if (!lotSupport) return null;
    const b = await lotSupport();
    if (!b?.data) return null;
    return { name: String(b.name || "mortex-support.zip"), data: new Uint8Array(b.data) };
  });

  gerer(CANAL.pow, async (_e, d) => {
    const ok =
      d &&
      typeof d.seed === "string" &&
      d.seed.length <= 128 &&
      typeof d.iid === "string" &&
      d.iid.length <= 64 &&
      Number.isInteger(d.bits) &&
      d.bits >= 1 &&
      d.bits <= 24;
    if (!ok) throw new Error("mloop : défi invalide");
    return resoudrePow({
      seed: d.seed,
      iid: d.iid,
      bits: d.bits,
      maxEssais: 2 ** 28,
      hashSync: (octets) => createHash("sha256").update(octets).digest(),
    });
  });

  // Le renderer dit si le module est utilisable : l'élément de menu (et son raccourci) suit.
  gerer(CANAL.actif, (_e, v) => {
    const item = electron.Menu?.getApplicationMenu?.()?.getMenuItemById?.(menuId);
    if (item) {
      item.enabled = !!v;
      item.visible = !!v;
    }
  });

  const ouvrir = () => {
    fenetre()?.webContents.send(CANAL.ouvrir);
  };

  return {
    /** Pour un menu construit dans le processus principal. (mORTEX construit le sien dans le renderer : voir DESCRIPTION.md.) */
    elementDeMenu: ({ libelle = "Envoyer un retour…", id = menuId } = {}) => ({
      id,
      label: libelle,
      accelerator: ACCELERATEUR,
      click: ouvrir,
    }),
    ouvrir,
    desinstaller: () => {
      for (const c of [
        CANAL.capturer,
        CANAL.get,
        CANAL.set,
        CANAL.remove,
        CANAL.appInfo,
        CANAL.lotSupport,
        CANAL.pow,
        CANAL.actif,
      ])
        ipcMain.removeHandler(c);
    },
  };
}
