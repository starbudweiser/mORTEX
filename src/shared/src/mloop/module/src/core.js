import { envoyerRetour, enTetesSignes, metaFinale } from "../../commun/envoi.js";
import { genererIdentite } from "../../commun/identite.js";
// Cœur du module de retours de mORTEX : identité de l'installation, contexte consenti, assemblage, envoi, réponses.
// Aucune dépendance au DOM : testable dans Node, branché dans Electron par un « hôte » (voir DESCRIPTION.md).
//
// hôte = {
//   storage: { get(k), set(k, v), remove(k) },          // « identite » doit être rangée dans un stockage protégé (safeStorage d'Electron)
//   appInfo: async () => ({ version, page, zoom, systeme, langue }),   // valeurs facultatives
//   capturePage: async () => Uint8Array (PNG),           // Electron : webContents.capturePage()
//   supportBundle: async () => ({ name, data }) | null,  // le lot de support caviardé existant de mORTEX (zip)
//   resoudrePow?: ({ seed, iid, bits }) => Promise<number>,   // solveur rapide du processus principal (facultatif)
//   fetch?, maintenant?
// }
// config = { enabled, relay, token, devKey, devName }   (produit par mloop-mortex, voir README)
import { open } from "../../commun/mloop-crypto.js";
import { resoudrePow } from "../../commun/pow.js";
import { MAX, CLIENT_ID, APP_ID, unb64url, dec, empreinteContenu } from "../../commun/protocole.js";

export const CONTEXTE = ["version", "page", "zoom", "systeme", "langue", "lot_support"];
const TITRE_MIN = 3;
const DELAI_HUMAIN_MS = 2000; // un formulaire rempli plus vite que ça n'est pas rempli par une personne

export function creerModule({ host, config, maintenant = host.maintenant ?? (() => Date.now()) }) {
  const relay = String(config.relay || "").replace(/\/+$/, "");
  const f = (...a) => (host.fetch ?? globalThis.fetch)(...a);
  let identite = null;
  let lotCache = null;

  const actif = () =>
    !!config && config.enabled === true && !!relay && !!config.token && !!config.devKey;

  async function obtenirIdentite() {
    if (identite) return identite;
    identite = (await host.storage.get("identite")) ?? null;
    if (!identite?.iid || !identite?.sigPriv || !identite?.clePriv) {
      identite = await genererIdentite();
      await host.storage.set("identite", identite);
    }
    return identite;
  }

  /** Efface l'identité : la suivante sera une installation nouvelle (nouvelle preuve de travail, retour de nouveau non vérifié). */
  async function oublierIdentite() {
    identite = null;
    await host.storage.remove("identite");
  }

  /** Ce que l'appli sait du contexte, avec les valeurs exactes qui seraient jointes : la liste de cases de l'écran de consentement. */
  async function contexteDisponible() {
    const info = (await host.appInfo?.()) ?? {};
    const out = [];
    for (const cle of CONTEXTE) {
      if (cle === "lot_support") {
        if (host.supportBundle) out.push({ cle, valeur: null, lourd: true });
        continue;
      }
      if (info[cle] !== undefined && info[cle] !== null && info[cle] !== "")
        out.push({ cle, valeur: String(info[cle]) });
    }
    return out;
  }

  /** Prépare le lot de support (zip caviardé de mORTEX). Appelé quand la personne coche la case, pas avant. */
  async function preparerLotSupport() {
    if (!host.supportBundle) return null;
    if (!lotCache) {
      const b = await host.supportBundle();
      if (!b?.data) return null;
      // Le nom du zip de mORTEX contient le nom du compte Nexus Mods : on ne l'envoie pas, le nom est fixe.
      lotCache = {
        name: "mortex-support.zip",
        mime: "application/zip",
        role: "support",
        data: new Uint8Array(b.data),
      };
    }
    return { name: lotCache.name, size: lotCache.data.length };
  }
  const oublierLotSupport = () => {
    lotCache = null;
  };

  async function capturer() {
    return new Uint8Array(await host.capturePage());
  }

  /**
   * Assemble ce qui partira, SANS rien envoyer : sert à l'aperçu avant envoi.
   * brouillon = { type, title, text, capture?: Uint8Array, fichiers?: [{ name, mime, data }], consentements: [cle…] }
   * Le contexte n'est joint que pour les clés consenties.
   */
  async function assembler(brouillon, id) {
    // L'identifiant et l'heure sont fixés à la première assemblée et gardés dans le brouillon : l'aperçu montre
    // exactement ce qui partira, et un renvoi après une panne réutilise le même identifiant (le relais l'acquitte sans recompter).
    brouillon._id ??= id ?? crypto.randomUUID();
    brouillon._creeLe ??= new Date(maintenant()).toISOString();
    id = brouillon._id;
    const id_ = await obtenirIdentite();
    const consent = new Set(brouillon.consentements ?? []);
    const dispo = await contexteDisponible();
    const contexte = {};
    for (const c of dispo)
      if (c.cle !== "lot_support" && consent.has(c.cle)) contexte[c.cle] = c.valeur;
    const fichiers = [];
    if (brouillon.capture?.length)
      fichiers.push({
        name: "capture.png",
        mime: "image/png",
        role: "capture",
        data: brouillon.capture,
      });
    if (consent.has("lot_support")) {
      if (!lotCache) await preparerLotSupport();
      if (lotCache) {
        contexte.lot_support = { fichier: lotCache.name, caviarde: true };
        fichiers.push(lotCache);
      }
    }
    for (const x of brouillon.fichiers ?? [])
      fichiers.push({
        name: x.name,
        mime: x.mime || "application/octet-stream",
        role: "file",
        data: new Uint8Array(x.data),
      });
    const meta = {
      type: brouillon.type === "wish" ? "wish" : "bug",
      title: String(brouillon.title ?? "").trim(),
      text: String(brouillon.text ?? "").trim(),
      createdAt: brouillon._creeLe,
      app: { id: APP_ID },
      contexte,
      consentements: [...consent].filter((c) => CONTEXTE.includes(c)).sort(),
    };
    const total = fichiers.reduce((a, x) => a + x.data.length, 0);
    return {
      id,
      meta,
      fichiers,
      apercu: {
        type: meta.type,
        titre: meta.title,
        texte: meta.text,
        contexte,
        fichiers: fichiers.map((x) => ({ name: x.name, role: x.role, size: x.data.length })),
        totalOctets: total,
        // Le JSON exact qui sera chiffré (la capture et les pièces sont listées, pas recopiées).
        json: JSON.stringify(metaFinale({ identite: id_, meta, fichiers, id }), null, 2),
      },
    };
  }

  /** Contrôles faits avant d'envoyer, avec les mêmes motifs que le relais : l'erreur arrive sans aller-retour réseau. */
  async function verifier(assemble) {
    const { meta, fichiers } = assemble;
    if (meta.title.length < TITRE_MIN) return "titre";
    const { len } = await empreinteContenu(meta.title, meta.text);
    if (len < MAX.longueurMin) return "vide";
    if (len > MAX.longueurMax) return "trop_long";
    if (fichiers.length > MAX.pieces) return "trop_de_pieces";
    if (
      fichiers.some((x) => x.data.length > MAX.partie) ||
      fichiers.reduce((a, x) => a + x.data.length, 0) > MAX.corps - 1024 * 1024
    )
      return "trop_gros";
    return null;
  }

  async function liste() {
    return (await host.storage.get("envoyes")) ?? [];
  }

  /**
   * Envoi. `brouillon.piege` : champ caché du formulaire (pot de miel) ; `brouillon.ouvertA` : instant d'ouverture du formulaire.
   * Un formulaire rempli par un robot est « envoyé » pour de faux : il reçoit un succès, rien ne part, rien n'est noté.
   */
  async function envoyer(brouillon, { onEtape } = {}) {
    if (!actif()) throw Object.assign(new Error("module coupé"), { code: "coupe" });
    if (await host.storage.get("distant_coupe"))
      throw Object.assign(new Error("coupé par le développeur"), { code: "coupe" });
    const piege = String(brouillon.piege ?? "").length > 0;
    const trop_vite =
      brouillon.ouvertA !== undefined && maintenant() - brouillon.ouvertA < DELAI_HUMAIN_MS;
    if (piege || trop_vite) return { ok: true, simule: true, id: crypto.randomUUID() };
    const a = await assembler(brouillon);
    const probleme = await verifier(a);
    if (probleme) throw Object.assign(new Error(probleme), { code: probleme });
    const ident = await obtenirIdentite();
    const resoudre =
      host.resoudrePow ?? ((d) => resoudrePow({ ...d, onProgres: (n) => onEtape?.("preuve", n) }));
    let r;
    try {
      r = await envoyerRetour({
        cfg: { relay, token: config.token, devKey: config.devKey },
        identite: ident,
        meta: a.meta,
        fichiers: a.fichiers,
        id: a.id,
        fetchImpl: f,
        resoudre,
        maintenant,
        onEtape,
        appVersion: (await host.appInfo?.())?.version,
      });
    } catch (e) {
      if (e.code === "bloque" || e.enabled === false) await host.storage.set("distant_coupe", true);
      throw e;
    }
    const envoyes = await liste();
    envoyes.push({
      id: a.id,
      type: a.meta.type,
      title: a.meta.title,
      createdAt: a.meta.createdAt,
      status: "sent",
      replies: [],
      fixedIn: null,
    });
    await host.storage.set("envoyes", envoyes);
    lotCache = null;
    delete brouillon._id;
    delete brouillon._creeLe; // un brouillon réutilisé repartira avec un nouvel identifiant
    return { ...r, simule: false };
  }

  /** Relève les réponses du développeur (requête signée), les range dans la liste locale et les acquitte. */
  async function relever() {
    if (!actif()) return { enabled: false, nouveaux: 0 };
    const ident = await obtenirIdentite();
    const chemin = `/v1/updates?install=${ident.iid}`;
    const aut = { Authorization: `Bearer ${CLIENT_ID}.${config.token}` };
    let r;
    try {
      r = await f(relay + chemin, {
        headers: {
          ...aut,
          ...(await enTetesSignes(ident, {
            methode: "GET",
            chemin,
            temps: Math.floor(maintenant() / 1000),
          })),
        },
        cache: "no-store",
      });
    } catch {
      return { enabled: true, nouveaux: 0, horsLigne: true };
    }
    if (r.status === 401 || r.status === 403) {
      await host.storage.set("distant_coupe", true);
      return { enabled: false, nouveaux: 0 };
    }
    const j = await r.json().catch(() => null);
    if (!j) return { enabled: true, nouveaux: 0 };
    if (j.enabled === false) {
      await host.storage.set("distant_coupe", true);
      return { enabled: false, nouveaux: 0 };
    }
    await host.storage.remove("distant_coupe");
    if (!j.items?.length) return { enabled: true, nouveaux: 0 };
    const envoyes = await liste();
    let nouveaux = 0;
    for (const it of j.items) {
      try {
        const m = JSON.parse(
          dec.decode(
            await open(ident.clePriv, unb64url(it.data.replace(/\+/g, "-").replace(/\//g, "_"))),
          ),
        );
        if (appliquer(envoyes, m)) nouveaux++;
      } catch {
        /* enveloppe illisible : on l'acquitte quand même, elle ne servirait à rien */
      }
    }
    await host.storage.set("envoyes", envoyes);
    const corps = new TextEncoder().encode(
      JSON.stringify({ install: ident.iid, ids: j.items.map((i) => i.id) }),
    );
    await f(relay + "/v1/updates/ack", {
      method: "POST",
      body: corps,
      headers: {
        ...aut,
        "Content-Type": "application/json",
        ...(await enTetesSignes(ident, {
          methode: "POST",
          chemin: "/v1/updates/ack",
          corps,
          temps: Math.floor(maintenant() / 1000),
        })),
      },
    }).catch(() => {});
    return { enabled: true, nouveaux };
  }

  function appliquer(envoyes, m) {
    const fb = envoyes.find((x) => x.id === m.fb);
    if (!fb) return false;
    if (["new", "wip", "done", "refused"].includes(m.status)) fb.status = m.status;
    if (typeof m.fixedIn === "string") fb.fixedIn = m.fixedIn.slice(0, 24);
    const images = (m.images || [])
      .filter(
        (i) =>
          /^image\/(png|jpeg)$/.test(i.mime) &&
          typeof i.data === "string" &&
          i.data.length < 1_400_000 &&
          /^[A-Za-z0-9+/=]+$/.test(i.data),
      )
      .map((i) => `data:${i.mime};base64,${i.data}`);
    if ((typeof m.text === "string" && m.text.trim()) || images.length)
      fb.replies.push({
        text: String(m.text ?? "")
          .trim()
          .slice(0, 4000),
        at: m.at,
        from: String(m.from ?? config.devName ?? "").slice(0, 60),
        images,
      });
    fb.unread = true;
    return true;
  }

  return {
    actif,
    obtenirIdentite,
    oublierIdentite,
    contexteDisponible,
    preparerLotSupport,
    oublierLotSupport,
    capturer,
    assembler,
    verifier,
    envoyer,
    relever,
    liste,
    config,
  };
}
