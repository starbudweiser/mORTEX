// Interface du module de retours de mORTEX : panneau latéral en 4 étapes (rédiger, contexte, aperçu, envoi) et « Mes retours ».
// Aucune dépendance. Tout ce qui touche au réseau, à l'identité et à l'assemblage passe par `core` (voir core.js).
//
//   const mod = monterModule({ core, stockage, langue: () => "fr", versionApp: () => "3.0.1", onChange })
//   → { ouvrir(onglet?), fermer(), basculer(), activer(bool), estActif(), estDisponible(), nonLus(), monterBouton(el), texte(cle, vars), detruire(), pret }
//
// `stockage` ({ get, set, remove }, le même que celui de l'hôte) est facultatif : sans lui, l'interrupteur « actif » et les
// réponses déjà lues ne survivent pas au redémarrage. Clés utilisées par l'interface : « actif », « lus » (en plus de celles du cœur).
//
// Ce fichier ne touche pas au DOM à l'import : les fonctions pures exportées se testent dans Node.
import { MAX, empreinteContenu } from "../../commun/protocole.js";
import { ouvrirAnnotateur, aplatir, canvasVersPng } from "./annotation.js";
import { el, icone, piegerTab, formaterTaille } from "./dom.js";
import { normaliserLangue, traduire } from "./i18n.js";

// ------------------------------------------------------------------ constantes et fonctions pures
export const TITRE_MIN = 3;
export const TITRE_MAX = 140;
export const PIECES_MAX = MAX.pieces; // capture annotée et lot de support compris
export const PARTIE_MAX = MAX.partie;
/** Ce que le cœur accepte réellement : le corps de l'envoi moins 1 Mio de marge pour le chiffrement (voir core.verifier). */
export const TOTAL_MAX = MAX.corps - 1024 * 1024;
const POLL_MS = 15 * 60 * 1000;
const GARDE_BASCULE_MS = 400; // le raccourci peut arriver deux fois (menu de l'hôte et clavier) : une seule bascule

/** Compare deux versions « 3.0.1 », « 3.1.0-beta » : -1, 0 ou 1. */
export function comparerVersions(a, b) {
  const pa = String(a)
      .split(/[.-]/)
      .map((x) => parseInt(x, 10) || 0),
    pb = String(b)
      .split(/[.-]/)
      .map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

/** Durée en phrase : « 1 seconde », « 5 minutes », « 2 heures ». `t` = fonction de traduction. */
export function formaterDelai(ms, t) {
  if (!Number.isFinite(ms) || ms <= 0) return t("delai_inconnu");
  const s = Math.ceil(ms / 1000);
  if (s < 60) return s === 1 ? t("delai_s_1") : t("delai_s_n", { n: s });
  const m = Math.ceil(s / 60);
  if (m < 60) return m === 1 ? t("delai_m_1") : t("delai_m_n", { n: m });
  const h = Math.ceil(m / 60);
  return h === 1 ? t("delai_h_1") : t("delai_h_n", { n: h });
}

/** Code d'erreur (du cœur ou du relais) → clé de texte et action proposée. */
export const ERREURS = Object.freeze({
  // refusés avant l'envoi, par core.verifier : à corriger dans la rédaction
  titre: { cle: "verif_titre", action: "redaction" },
  vide: { cle: "verif_vide", action: "redaction" },
  trop_long: { cle: "verif_trop_long", action: "redaction" },
  trop_de_pieces: { cle: "verif_pieces", action: "redaction" },
  trop_gros: { cle: "verif_trop_gros", action: "redaction" },
  doublon: { cle: "err_doublon", action: "redaction" },
  // passagers : on peut réessayer
  reseau: { cle: "err_reseau", action: "reessayer" },
  interne: { cle: "err_interne", action: "reessayer" },
  preuve: { cle: "err_preuve", action: "reessayer" },
  signature: { cle: "err_signature", action: "reessayer" },
  horloge: { cle: "err_horloge", action: "reessayer" },
  jeton: { cle: "err_refus", action: "reessayer" },
  refus: { cle: "err_refus", action: "reessayer" },
  limite_minute: { cle: "err_limite_minute", action: "reessayer" },
  limite_jour: { cle: "err_limite_jour", action: "reessayer" },
  limite_ip: { cle: "err_limite_ip", action: "reessayer" },
  limite_inscriptions: { cle: "err_limite_inscriptions", action: "reessayer" },
  limite_octets: { cle: "err_limite_octets", action: "reessayer" },
  // le module se masque
  bloque: { cle: "err_coupe", action: "coupe" },
  coupe: { cle: "err_coupe", action: "coupe" },
});
export const erreurDe = (code) => ERREURS[code] ?? { cle: "err_autre", action: "reessayer" };

const nouveauBrouillon = () => ({
  type: "bug",
  title: "",
  text: "",
  piege: "",
  ouvertA: null,
  consentements: [],
  fichiers: [],
  capture: null,
});
const MAC = () =>
  /Mac|iPhone|iPad/.test(
    (typeof navigator !== "undefined" && (navigator.platform || navigator.userAgent)) || "",
  );
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
/** Attend n images affichées, au plus 150 ms (une page en arrière-plan ne reçoit pas requestAnimationFrame). */
const images = (n = 2) =>
  Promise.race([
    new Promise((res) => {
      const f = () => (--n <= 0 ? res() : requestAnimationFrame(f));
      requestAnimationFrame(f);
    }),
    attendre(150),
  ]);
const mouvementReduit = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const IMAGE_RE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
const ROLES = {
  capture: "apercu_role_capture",
  support: "apercu_role_support",
  file: "apercu_role_file",
};
const ETATS = { sent: "blue", new: "blue", wip: "orange", done: "green", refused: "red" };

async function decoderImage(png) {
  const blob = new Blob([png], { type: "image/png" });
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob);
    } catch {
      /* repli ci-dessous */
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ------------------------------------------------------------------ module
export function monterModule({ core, racine, langue, versionApp, onChange, stockage } = {}) {
  if (!core) throw new Error("monterModule : `core` est requis");
  const mem = new Map();
  const lire = async (k) => {
    try {
      return stockage ? await stockage.get(k) : mem.get(k);
    } catch {
      return undefined;
    }
  };
  const ecrire = async (k, v) => {
    try {
      if (stockage) await stockage.set(k, v);
      else mem.set(k, v);
    } catch {
      /* le stockage de l'hôte peut être indisponible */
    }
  };

  const S = {
    utilisateur: false,
    coupe: false,
    branche: false,
    pretOk: false,
    detruit: false,
    ouvert: false,
    ouverture: false,
    onglet: "nouveau",
    etape: 1,
    brouillon: nouveauBrouillon(),
    capt: null, // { bitmap, original: Uint8Array, annot: { formes: [], recadrage: null } }
    captureEnCours: false,
    captureErreur: false,
    captureRetiree: false,
    urlVignette: null,
    urlVignetteDe: null,
    msg: null,
    msgPj: null,
    ctx: { liste: null, msg: null, lot: { etat: "idle", taille: 0, jeton: 0 } },
    apercu: null,
    apercuErreur: null,
    urlApercu: null,
    envoi: null,
    annule: false,
    abandon: null,
    liste: [],
    lus: {},
    nonLus: 0,
    releve: "idle",
    el: {},
    annotateur: null,
    lightbox: null,
    precedent: null,
    inertes: [],
    bouton: null,
    timer: null,
    dernierBascule: 0,
  };

  const langueCourante = () =>
    normaliserLangue(
      langue?.() ?? (typeof document !== "undefined" ? document.documentElement.lang : "en"),
    );
  const devNom = () => core.config?.devName || "Starbudweiser";
  const MOD = () => (MAC() ? "⌘" : "Ctrl+");
  const RACCOURCI = () => (MAC() ? "⌘⇧B" : "Ctrl+Shift+B");
  const t = (cle, vars = {}) =>
    traduire(langueCourante(), cle, { dev: devNom(), mod: MOD(), raccourci: RACCOURCI(), ...vars });
  const taille = (n) => formaterTaille(n, langueCourante());
  const version = () => {
    try {
      return String(versionApp?.() ?? "");
    } catch {
      return "";
    }
  };
  const dateCourte = (iso) => {
    try {
      return new Date(iso).toLocaleString(langueCourante(), {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return String(iso ?? "");
    }
  };
  const emettre = () => {
    try {
      onChange?.();
    } catch {
      /* l'hôte ne doit pas casser le module */
    }
  };

  // ---------------------------------------------------------------- disponibilité
  const estActif = () => S.utilisateur;
  const disponible = () => S.pretOk && S.utilisateur && !S.coupe && !!core.actif?.();

  async function rafraichirDispo() {
    const avant = disponible();
    S.coupe = !!(await lire("distant_coupe"));
    if (avant !== disponible()) {
      appliquerEtat();
      emettre();
    }
  }

  function appliquerEtat() {
    const veille = S.utilisateur && !!core.actif?.();
    if (veille && !S.branche) brancher();
    else if (!veille && S.branche) debrancher();
    if (!disponible() && S.ouvert && S.envoi?.phase !== "coupe") fermer();
    majBouton();
  }

  function brancher() {
    S.branche = true;
    document.addEventListener("keydown", surRaccourci, true);
    S.timer = setInterval(() => {
      releve();
    }, POLL_MS);
    releve();
  }
  function debrancher() {
    S.branche = false;
    document.removeEventListener("keydown", surRaccourci, true);
    clearInterval(S.timer);
    S.timer = null;
    fermer();
  }
  function surRaccourci(e) {
    if (!disponible() && !S.ouvert) return;
    const modOk = MAC() ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
    if (
      modOk &&
      e.shiftKey &&
      !e.altKey &&
      (e.code === "KeyB" || String(e.key).toLowerCase() === "b")
    ) {
      e.preventDefault();
      e.stopPropagation();
      basculer();
    }
  }
  function basculer() {
    const m = Date.now();
    if (m - S.dernierBascule < GARDE_BASCULE_MS) return;
    S.dernierBascule = m;
    if (S.ouvert) fermer();
    else ouvrir();
  }

  async function activer(v) {
    S.utilisateur = !!v;
    appliquerEtat();
    emettre();
    await ecrire("actif", S.utilisateur);
  }

  // ---------------------------------------------------------------- réponses du développeur
  const signature = (f) => `${f.status ?? ""}|${f.fixedIn ?? ""}|${f.replies?.length ?? 0}`;
  async function rafraichirListe() {
    try {
      S.liste = (await core.liste()) ?? [];
    } catch {
      S.liste = [];
    }
    const avant = S.nonLus;
    S.nonLus = S.liste.filter((f) => f.unread && S.lus[f.id] !== signature(f)).length;
    if (avant !== S.nonLus) {
      majBouton();
      emettre();
      if (S.el.racine) {
        rendreOnglets();
        if (S.el.zoneBandeau && S.onglet === "nouveau" && S.etape === 1)
          S.el.zoneBandeau.replaceChildren(...[bandeauNonLus()].filter(Boolean));
      }
    }
  }
  async function marquerLus() {
    let change = false;
    for (const f of S.liste)
      if (f.unread && S.lus[f.id] !== signature(f)) {
        S.lus[f.id] = signature(f);
        change = true;
      }
    if (change) {
      await ecrire("lus", S.lus);
      await rafraichirListe();
    }
  }
  async function releve(manuel = false) {
    if (S.releve === "cours") return;
    if (!S.utilisateur || !core.actif?.()) return;
    S.releve = "cours";
    if (manuel && S.el.racine && S.onglet === "retours") rendre();
    let r = null;
    try {
      r = await core.relever();
    } catch {
      r = { horsLigne: true };
    }
    S.releve = r?.horsLigne ? "hors" : manuel && !r?.nouveaux ? "ok" : "idle";
    await rafraichirDispo();
    await rafraichirListe();
    if (S.el.racine && S.onglet === "retours") rendre();
    return r;
  }

  // ---------------------------------------------------------------- bouton facultatif
  function monterBouton(conteneur) {
    demonterBouton();
    const badge = el("span", { class: "mlf-badge", hidden: true, "aria-hidden": "true" });
    const lib = el("span", {}, t("bouton"));
    const b = el(
      "button",
      {
        type: "button",
        class: "mlf-trigger",
        title: t("bouton_titre"),
        "aria-label": t("bouton_titre"),
        onclick: () => ouvrir(S.nonLus ? "retours" : "nouveau"),
      },
      icone("chat"),
      lib,
      badge,
    );
    b._lib = lib;
    b._badge = badge;
    conteneur.append(b);
    S.bouton = b;
    majBouton();
    return b;
  }
  function demonterBouton() {
    S.bouton?.remove();
    S.bouton = null;
  }
  function majBouton() {
    const b = S.bouton;
    if (!b) return;
    b.hidden = !disponible();
    b.setAttribute("aria-label", t("bouton_titre"));
    b.setAttribute("title", t("bouton_titre"));
    b._lib.textContent = t("bouton");
    b._badge.hidden = !S.nonLus;
    b._badge.textContent = S.nonLus > 9 ? "9+" : String(S.nonLus);
  }

  // ---------------------------------------------------------------- brouillon : calculs
  const brouillonVide = () => {
    const b = S.brouillon;
    return (
      !b.title.trim() &&
      !b.text.trim() &&
      !b.fichiers.length &&
      !b.consentements.length &&
      !(S.capt?.annot.formes.length || S.capt?.annot.recadrage)
    );
  };
  const lotCoche = () => S.brouillon.consentements.includes("lot_support");
  const nbPieces = () =>
    (S.brouillon.capture ? 1 : 0) + (lotCoche() ? 1 : 0) + S.brouillon.fichiers.length;
  const octets = () =>
    (S.brouillon.capture?.length ?? 0) +
    (lotCoche() ? S.ctx.lot.taille : 0) +
    S.brouillon.fichiers.reduce((a, f) => a + f.data.length, 0);

  function reinitialiserBrouillon() {
    core.oublierLotSupport?.();
    S.capt?.bitmap?.close?.();
    revoquer("urlVignette");
    revoquer("urlApercu");
    S.brouillon = nouveauBrouillon();
    S.brouillon.ouvertA = Date.now();
    S.capt = null;
    S.captureErreur = false;
    S.captureRetiree = false;
    S.msg = null;
    S.msgPj = null;
    S.apercu = null;
    S.apercuErreur = null;
    S.ctx = {
      liste: null,
      msg: null,
      lot: { etat: "idle", taille: 0, jeton: S.ctx.lot.jeton + 1 },
    };
    if (S.el.piege) S.el.piege.value = "";
  }
  function revoquer(cle) {
    if (S[cle]) {
      URL.revokeObjectURL(S[cle]);
      S[cle] = null;
    }
  }
  const urlPng = (octetsPng) => URL.createObjectURL(new Blob([octetsPng], { type: "image/png" }));

  // ---------------------------------------------------------------- capture
  /** Prend la capture via l'hôte. Si le panneau est à l'écran, il est masqué le temps de la prise : il n'apparaît jamais dessus. */
  async function prendreCapture() {
    S.captureEnCours = true;
    S.captureErreur = false;
    S.captureRetiree = false;
    const r = S.el.racine;
    if (r) {
      r.style.visibility = "hidden";
      await images(2);
      await attendre(60);
    }
    let png = null;
    try {
      png = await core.capturer();
    } catch {
      png = null;
    }
    if (r) r.style.visibility = "";
    S.captureEnCours = false;
    S.capt?.bitmap?.close?.();
    if (!png?.length) {
      S.capt = null;
      S.brouillon.capture = null;
      S.captureErreur = true;
      return false;
    }
    try {
      const bitmap = await decoderImage(png);
      S.capt = { bitmap, original: png, annot: { formes: [], recadrage: null } };
      S.brouillon.capture =
        png.length > PARTIE_MAX ? await canvasVersPng(aplatir(bitmap, [], null)) : png;
      majVignette();
      return true;
    } catch {
      S.capt = null;
      S.brouillon.capture = null;
      S.captureErreur = true;
      return false;
    }
  }
  function majVignette() {
    revoquer("urlVignette");
    if (S.brouillon.capture) S.urlVignette = urlPng(S.brouillon.capture);
  }
  async function recalculerCapture() {
    const c = S.capt;
    if (!c) return;
    const { formes, recadrage } = c.annot;
    if (!formes.length && !recadrage)
      S.brouillon.capture =
        c.original.length > PARTIE_MAX
          ? await canvasVersPng(aplatir(c.bitmap, [], null))
          : c.original;
    else S.brouillon.capture = await canvasVersPng(aplatir(c.bitmap, formes, recadrage));
    majVignette();
  }
  function retirerCapture() {
    S.capt?.bitmap?.close?.();
    S.capt = null;
    S.brouillon.capture = null;
    S.captureErreur = false;
    S.captureRetiree = true;
    revoquer("urlVignette");
  }

  // ---------------------------------------------------------------- ouverture et fermeture
  async function ouvrir(onglet = "nouveau") {
    if (S.detruit || S.ouverture || !disponible()) return;
    S.ouverture = true;
    try {
      onglet = onglet === "retours" || onglet === "liste" ? "retours" : "nouveau";
      if (!S.ouvert) {
        S.precedent = document.activeElement;
        if (!S.brouillon.ouvertA || brouillonVide()) S.brouillon.ouvertA = Date.now();
        const enCours = S.envoi && S.envoi.phase !== "annule";
        if (!enCours) {
          S.etape = 1;
          S.envoi = null;
        }
        // La capture se prend AVANT que le panneau n'existe : il ne peut pas apparaître dessus.
        // Brouillon vide : capture neuve. Brouillon commencé : on garde la sienne, sauf si elle manque sans avoir été retirée.
        if (onglet === "nouveau" && !enCours && (brouillonVide() || (!S.capt && !S.captureRetiree)))
          await prendreCapture();
        monter();
        S.onglet = onglet;
        rendre(onglet === "nouveau" ? { focus: "titre" } : { focus: "onglet-retours" });
        rafraichirListe();
        releve();
      } else {
        changerOnglet(onglet);
      }
    } finally {
      S.ouverture = false;
    }
  }

  function monter() {
    const parent = racine ?? document.body;
    S.el.racine?.remove();
    const scrim = el("div", {
      class: "mlf-scrim",
      "aria-hidden": "true",
      onclick: () => {
        if (!bloquantEnCours()) fermer();
      },
    });
    const piege = el("input", {
      type: "text",
      name: "website",
      id: "mlf-website",
      tabindex: "-1",
      autocomplete: "off",
      value: S.brouillon.piege,
      oninput: (e) => {
        S.brouillon.piege = e.target.value;
      },
    });
    const entete = el("header", { class: "mlf-head" });
    const onglets = el("div", {
      class: "mlf-tabs",
      role: "tablist",
      "aria-label": t("onglets_aria"),
    });
    const etapes = el("ol", { class: "mlf-etapes", "aria-label": t("etapes_aria") });
    const corps = el("div", { class: "mlf-body", role: "tabpanel", id: "mlf-panneau" });
    const pied = el("footer", { class: "mlf-foot" });
    const tiroir = el(
      "aside",
      {
        class: "mlf-drawer",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "mlf-titre",
        tabindex: "-1",
      },
      entete,
      onglets,
      etapes,
      corps,
      pied,
      el(
        "div",
        { class: "mlf-piege", "aria-hidden": "true" },
        el("label", { for: "mlf-website" }, "Website"),
        piege,
      ),
    );
    const r = el("div", { class: "mlf-root" }, scrim, tiroir);
    S.el = { racine: r, tiroir, entete, onglets, etapes, corps, pied, piege };
    parent.append(r);
    // Le reste de la page ne reçoit plus ni focus ni lecteur d'écran : aria-modal ne suffit pas partout.
    S.inertes = [];
    for (const n of parent.children)
      if (n !== r && !n.inert) {
        n.inert = true;
        S.inertes.push(n);
      }
    S.ouvert = true;
    document.addEventListener("keydown", surTouche, true);
    void r.offsetWidth; // fige l'état de départ, puis lance la transition sans dépendre de requestAnimationFrame
    r.classList.add("mlf-in");
  }

  function fermer() {
    if (!S.ouvert) return;
    S.ouvert = false;
    S.annotateur?.fermer();
    S.annotateur = null;
    S.lightbox?.remove();
    S.lightbox = null;
    document.removeEventListener("keydown", surTouche, true);
    for (const n of S.inertes) n.inert = false;
    S.inertes = [];
    const r = S.el.racine;
    S.el = {};
    revoquer("urlApercu");
    if (r) {
      r.classList.remove("mlf-in");
      if (mouvementReduit()) r.remove();
      else setTimeout(() => r.remove(), 230);
    }
    const p = S.precedent;
    S.precedent = null;
    if (p && document.contains(p) && typeof p.focus === "function")
      p.focus({ preventScroll: true });
    // Un retour envoyé ou un message de fin a été lu : la fois suivante, on repart d'un formulaire neuf.
    if (S.envoi && S.envoi.phase !== "cours") {
      const ph = S.envoi.phase;
      S.envoi = null;
      S.etape = 1;
      if (ph === "ok") reinitialiserBrouillon();
    }
    emettre();
  }

  const bloquantEnCours = () =>
    S.onglet === "nouveau" && S.etape === 4 && S.envoi?.phase === "cours";

  function surTouche(e) {
    if (!S.ouvert) return;
    if (S.annotateur) return; // l'éditeur a son propre gestionnaire
    if (S.lightbox) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        fermerLightbox();
      } else if (piegerTab(e, S.lightbox)) e.stopPropagation();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (!bloquantEnCours()) fermer();
      return;
    }
    if (
      e.key === "Enter" &&
      (e.metaKey || e.ctrlKey) &&
      S.onglet === "nouveau" &&
      S.etape === 3 &&
      S.apercu
    ) {
      e.preventDefault();
      e.stopPropagation();
      lancerEnvoi();
      return;
    }
    if (S.el.tiroir && piegerTab(e, S.el.tiroir)) e.stopPropagation();
  }

  function changerOnglet(onglet) {
    if (S.onglet === onglet) return;
    S.onglet = onglet;
    if (onglet === "retours") {
      rafraichirListe();
    } else if (!S.capt && !S.captureRetiree && !S.captureEnCours && S.etape === 1 && !S.envoi) {
      prendreCapture().then(() => rendre({ focus: "onglet-nouveau" }));
    }
    rendre({ focus: onglet === "retours" ? "onglet-retours" : "onglet-nouveau" });
  }

  // ---------------------------------------------------------------- rendu
  /** Re-rend tout le contenu du panneau. `focus` = identifiant data-foc à remettre (par défaut, celui qui l'avait). */
  function rendre({ focus } = {}) {
    if (!S.el.racine) return;
    const actif = document.activeElement?.closest?.("[data-foc]");
    const memo =
      actif && S.el.tiroir.contains(actif)
        ? { id: actif.dataset.foc, d: actif.selectionStart, f: actif.selectionEnd }
        : null;
    const hautCorps = S.el.corps.scrollTop;
    rendreEntete();
    rendreOnglets();
    rendreEtapes();
    S.el.corps.replaceChildren();
    S.el.pied.replaceChildren();
    S.el.corps.setAttribute(
      "aria-labelledby",
      S.onglet === "retours" ? "mlf-onglet-retours" : "mlf-onglet-nouveau",
    );
    if (S.onglet === "retours") rendreListe();
    else [rendreRedaction, rendreContexte, rendreApercu, rendreEnvoi][S.etape - 1]();
    // En haut pour un nouvel écran (titre d'étape, premier champ, onglet) ; sinon on garde la position de lecture.
    const enHaut = ["etape-titre", "titre", "onglet-nouveau", "onglet-retours"].includes(focus);
    S.el.corps.scrollTop = enHaut ? 0 : hautCorps;
    const cible = focus ?? memo?.id;
    const n = cible && S.el.tiroir.querySelector(`[data-foc="${cible}"]`);
    if (n) {
      n.focus({ preventScroll: !focus });
      if (!focus && memo?.d != null && n.setSelectionRange) {
        try {
          n.setSelectionRange(memo.d, memo.f);
        } catch {
          /* type sans sélection */
        }
      }
    } else if (focus) S.el.tiroir.focus();
    // Un message d'erreur qui vient d'apparaître doit se voir, même sous la case qui vient de prendre le focus.
    if (focus && !enHaut)
      S.el.corps.querySelector('[role="alert"]')?.scrollIntoView({ block: "nearest" });
  }

  function rendreEntete() {
    S.el.entete.replaceChildren(
      el(
        "div",
        { class: "mlf-grow" },
        el("h1", { class: "mlf-titre", id: "mlf-titre" }, t("titre")),
        el("p", { class: "mlf-sub" }, t("sous_titre")),
      ),
      el(
        "button",
        {
          type: "button",
          class: "mlf-round",
          title: t("fermer"),
          "aria-label": t("fermer"),
          "data-foc": "fermer",
          onclick: fermer,
        },
        icone("close"),
      ),
    );
  }

  function rendreOnglets() {
    if (!S.el.onglets) return;
    const mk = (id, cle, extra) =>
      el(
        "button",
        {
          type: "button",
          role: "tab",
          id: "mlf-onglet-" + id,
          class: "mlf-tab",
          "data-foc": "onglet-" + id,
          "aria-selected": String(S.onglet === id),
          "aria-controls": "mlf-panneau",
          tabindex: S.onglet === id ? "0" : "-1",
          onclick: () => changerOnglet(id),
          onkeydown: (e) => {
            if (
              e.key === "ArrowLeft" ||
              e.key === "ArrowRight" ||
              e.key === "Home" ||
              e.key === "End"
            ) {
              e.preventDefault();
              changerOnglet(id === "nouveau" ? "retours" : "nouveau");
            }
          },
        },
        t(cle),
        extra,
      );
    const badge = S.nonLus
      ? el(
          "span",
          { class: "mlf-badge mlf-badge-i", "aria-label": t("badge_non_lus", { n: S.nonLus }) },
          S.nonLus > 9 ? "9+" : String(S.nonLus),
        )
      : null;
    const n = S.liste.length
      ? el("span", { class: "mlf-tab-n", "aria-hidden": "true" }, String(S.liste.length))
      : null;
    S.el.onglets.replaceChildren(
      mk("nouveau", "onglet_nouveau"),
      mk("retours", "onglet_liste", [n, badge]),
    );
  }

  function rendreEtapes() {
    const vis = S.onglet === "nouveau";
    S.el.etapes.hidden = !vis;
    if (!vis) return;
    const noms = [t("etape_1"), t("etape_2"), t("etape_3"), t("etape_4")];
    S.el.etapes.replaceChildren(
      ...noms.map((nom, i) => {
        const n = i + 1,
          etat = n < S.etape ? "fait" : n === S.etape ? "courant" : "avenir";
        return el(
          "li",
          {
            class: "mlf-etape",
            "data-etat": etat,
            "aria-current": etat === "courant" ? "step" : null,
            "aria-label": t("etape_annonce", { n, total: 4, nom }),
          },
          el(
            "span",
            { class: "mlf-etape-n", "aria-hidden": "true" },
            etat === "fait" ? icone("check") : String(n),
          ),
          el("span", { class: "mlf-etape-t", "aria-hidden": "true" }, nom),
        );
      }),
    );
  }

  const message = (m, role = "alert") =>
    m && el("p", { class: `mlf-msg mlf-msg-${m.genre ?? "err"}`, role }, m.texte);
  const titreEtape = (cle) =>
    el("h2", { class: "mlf-h", tabindex: "-1", "data-foc": "etape-titre" }, t(cle));
  /** Re-rend seulement si la personne est toujours sur cette étape (retour d'un travail asynchrone). */
  function rendreSiEtape(n, opts) {
    if (S.ouvert && S.onglet === "nouveau" && S.etape === n) rendre(opts);
  }
  function allerA(n, focus = "etape-titre") {
    S.etape = n;
    S.msg = null;
    rendre({ focus });
  }

  // ---- étape 1 : rédaction
  const bandeauNonLus = () =>
    S.nonLus
      ? el(
          "div",
          { class: "mlf-bandeau" },
          el("span", {}, S.nonLus === 1 ? t("non_lus_1") : t("non_lus_n", { n: S.nonLus })),
          el(
            "button",
            { type: "button", class: "mlf-lien", onclick: () => changerOnglet("retours") },
            t("voir"),
          ),
        )
      : null;
  function rendreRedaction() {
    const b = S.brouillon,
      c = S.el.corps,
      p = S.el.pied;
    S.el.zoneBandeau = el("div", { class: "mlf-zone-bandeau" }, bandeauNonLus());
    c.append(S.el.zoneBandeau, titreEtape("etape_1"));

    const radio = (val, cle, ic) =>
      el(
        "label",
        { class: "mlf-seg-o" },
        el("input", {
          type: "radio",
          name: "mlf-type",
          value: val,
          checked: b.type === val,
          "data-foc": "type-" + val,
          onchange: () => {
            b.type = val;
            majTextes();
          },
        }),
        el("span", { class: "mlf-seg-t" }, icone(ic), t(cle)),
      );
    c.append(
      el(
        "fieldset",
        { class: "mlf-champ" },
        el("legend", { class: "mlf-lbl" }, t("type_label")),
        el(
          "div",
          { class: "mlf-seg", role: "radiogroup" },
          radio("bug", "type_bug", "bug"),
          radio("wish", "type_wish", "idea"),
        ),
      ),
    );

    const idMsg = "mlf-msg-redaction";
    const titre = el("input", {
      class: "mlf-field",
      type: "text",
      id: "mlf-in-titre",
      maxlength: String(TITRE_MAX),
      value: b.title,
      "data-foc": "titre",
      "aria-describedby": idMsg,
      autocomplete: "off",
      oninput: (e) => {
        b.title = e.target.value;
        majPiedRedaction();
      },
    });
    const texte = el("textarea", {
      class: "mlf-ta",
      id: "mlf-in-texte",
      rows: "5",
      maxlength: String(MAX.longueurMax),
      value: b.text,
      "data-foc": "texte",
      "aria-describedby": idMsg,
      oninput: (e) => {
        b.text = e.target.value;
        majPiedRedaction();
      },
    });
    const lblTexte = el("span", { class: "mlf-lbl" });
    const majTextes = () => {
      const bug = b.type === "bug";
      titre.placeholder = t(bug ? "titre_ph_bug" : "titre_ph_wish");
      texte.placeholder = t(bug ? "texte_ph_bug" : "texte_ph_wish");
      lblTexte.textContent = t(bug ? "texte_label_bug" : "texte_label_wish");
    };
    majTextes();
    c.append(
      el(
        "label",
        { class: "mlf-champ" },
        el("span", { class: "mlf-lbl" }, t("titre_label")),
        titre,
      ),
      el("label", { class: "mlf-champ" }, lblTexte, texte),
    );

    // capture
    const carte = el("div", { class: "mlf-card mlf-cap" });
    if (S.captureEnCours)
      carte.append(el("p", { class: "mlf-sub", role: "status" }, t("capture_en_cours")));
    else if (S.capt && S.urlVignette) {
      const n = S.capt.annot.formes.length + (S.capt.annot.recadrage ? 1 : 0);
      carte.append(
        el("img", { class: "mlf-thumb", src: S.urlVignette, alt: t("capture_alt") }),
        el(
          "div",
          { class: "mlf-grow mlf-col" },
          el(
            "p",
            { class: "mlf-sub" },
            n === 0 ? t("annotations_0") : n === 1 ? t("annotations_1") : t("annotations_n", { n }),
            el("br"),
            t("capture_info"),
          ),
          el(
            "div",
            { class: "mlf-row" },
            el(
              "button",
              { type: "button", class: "mlf-btn", "data-foc": "annoter", onclick: ouvrirEditeur },
              icone("pencil"),
              t("annoter"),
            ),
            el(
              "button",
              {
                type: "button",
                class: "mlf-btn",
                "data-foc": "reprendre",
                onclick: async () => {
                  await prendreCapture();
                  rendre({ focus: "reprendre" });
                },
              },
              icone("refresh"),
              t("reprendre"),
            ),
            el(
              "button",
              {
                type: "button",
                class: "mlf-btn",
                "data-foc": "retirer-capture",
                onclick: () => {
                  retirerCapture();
                  rendre({ focus: "prendre" });
                },
              },
              icone("x"),
              t("retirer"),
            ),
          ),
        ),
      );
    } else {
      carte.append(
        el(
          "p",
          { class: "mlf-sub mlf-grow" },
          S.captureErreur ? t("err_capture") : t("pas_de_capture"),
        ),
        el(
          "button",
          {
            type: "button",
            class: "mlf-btn",
            "data-foc": "prendre",
            onclick: async () => {
              await prendreCapture();
              rendre({ focus: "annoter" });
            },
          },
          icone("image"),
          t("prendre_capture"),
        ),
      );
    }
    c.append(
      el(
        "div",
        { class: "mlf-champ" },
        el("span", { class: "mlf-lbl" }, t("capture_label")),
        carte,
      ),
    );

    // pièces jointes
    const sel = el("input", {
      type: "file",
      multiple: true,
      hidden: true,
      tabindex: "-1",
      "aria-hidden": "true",
      onchange: async (e) => {
        const l = [...e.target.files];
        e.target.value = "";
        await ajouterFichiers(l);
        rendre({ focus: "ajouter-pj" });
      },
    });
    const puces = b.fichiers.map((f, i) =>
      el(
        "li",
        { class: "mlf-chip" },
        icone(f.mime.startsWith("image/") ? "image" : "file"),
        el("span", { class: "mlf-ell", title: f.name }, f.name),
        el("span", { class: "mlf-sub" }, taille(f.data.length)),
        el(
          "button",
          {
            type: "button",
            class: "mlf-x",
            "aria-label": t("pj_retirer", { nom: f.name }),
            title: t("retirer"),
            "data-foc": "pj-" + i,
            onclick: () => {
              b.fichiers.splice(i, 1);
              S.msgPj = null;
              rendre({ focus: "ajouter-pj" });
            },
          },
          icone("x"),
        ),
      ),
    );
    c.append(
      el(
        "div",
        { class: "mlf-champ" },
        el("span", { class: "mlf-lbl" }, t("pj_label")),
        el(
          "p",
          { class: "mlf-aide" },
          t("pj_aide", { max: PIECES_MAX, taille: taille(TOTAL_MAX) }),
        ),
        el("ul", { class: "mlf-chips" }, puces),
        el(
          "div",
          { class: "mlf-row" },
          el(
            "button",
            {
              type: "button",
              class: "mlf-btn",
              "data-foc": "ajouter-pj",
              onclick: () => sel.click(),
            },
            icone("plus"),
            t("pj_ajouter"),
          ),
          sel,
        ),
        S.msgPj?.length
          ? el(
              "div",
              { class: "mlf-msgs", role: "alert" },
              S.msgPj.map((m) => el("p", { class: "mlf-msg mlf-msg-err" }, m)),
            )
          : null,
      ),
    );
    const erreur = message(S.msg);
    if (erreur) {
      erreur.id = idMsg;
      c.append(erreur);
    } else c.append(el("span", { id: idMsg, hidden: true }));

    p.append(...piedRedaction().filter(Boolean));
  }
  const piedRedaction = () => [
    brouillonVide()
      ? null
      : el(
          "button",
          {
            type: "button",
            class: "mlf-btn mlf-ghost",
            "data-foc": "effacer",
            onclick: () => {
              reinitialiserBrouillon();
              prendreCapture().then(() => rendre({ focus: "titre" }));
              rendre({ focus: "titre" });
            },
          },
          t("effacer_brouillon"),
        ),
    el("span", { class: "mlf-grow" }),
    el(
      "button",
      {
        type: "button",
        class: "mlf-btn mlf-primary",
        "data-foc": "continuer",
        onclick: continuerRedaction,
      },
      t("continuer"),
    ),
  ];
  /** Le pied de la rédaction change dès qu'on tape : « Effacer le brouillon » apparaît sans attendre un nouveau rendu. */
  function majPiedRedaction() {
    if (S.el.pied && S.onglet === "nouveau" && S.etape === 1)
      S.el.pied.replaceChildren(...piedRedaction().filter(Boolean));
  }

  async function ajouterFichiers(liste) {
    const refus = (S.msgPj = []);
    const b = S.brouillon;
    for (const f of liste) {
      if (nbPieces() >= PIECES_MAX) {
        refus.push(t("pj_err_nombre", { max: PIECES_MAX }));
        return;
      }
      if (!f.size) {
        refus.push(t("pj_err_vide", { nom: f.name }));
        continue;
      }
      if (f.size > PARTIE_MAX) {
        refus.push(t("pj_err_partie", { nom: f.name, taille: taille(PARTIE_MAX) }));
        continue;
      }
      if (octets() + f.size > TOTAL_MAX) {
        refus.push(t("pj_err_taille", { nom: f.name, taille: taille(TOTAL_MAX) }));
        continue;
      }
      try {
        b.fichiers.push({
          name: f.name,
          mime: f.type || "application/octet-stream",
          data: new Uint8Array(await f.arrayBuffer()),
        });
      } catch {
        refus.push(t("pj_err_lecture", { nom: f.name }));
      }
    }
  }

  /** Mêmes règles que core.verifier, pour dire ce qui manque avant de quitter la rédaction. */
  async function verifierRedaction() {
    const b = S.brouillon;
    if (b.title.trim().length < TITRE_MIN) return "titre";
    const { len } = await empreinteContenu(b.title.trim(), b.text.trim());
    if (len < MAX.longueurMin) return "vide";
    if (len > MAX.longueurMax) return "trop_long";
    if (nbPieces() > PIECES_MAX) return "trop_de_pieces";
    if (octets() > TOTAL_MAX) return "trop_gros";
    return null;
  }
  const texteVerif = (code) =>
    t(erreurDe(code).cle, {
      min: code === "titre" ? TITRE_MIN : MAX.longueurMin,
      max: code === "trop_long" ? MAX.longueurMax : PIECES_MAX,
      taille: taille(TOTAL_MAX),
    });

  async function continuerRedaction() {
    const code = await verifierRedaction();
    if (code) {
      S.msg = { texte: texteVerif(code) };
      rendre({ focus: code === "titre" || code === "vide" ? "titre" : "ajouter-pj" });
      return;
    }
    S.msg = null;
    S.etape = 2;
    S.ctx.liste = null;
    S.ctx.msg = null;
    rendre({ focus: "etape-titre" });
    try {
      S.ctx.liste = await core.contexteDisponible();
    } catch {
      S.ctx.liste = [];
    }
    if (S.etape === 2) rendre({ focus: "etape-titre" });
  }

  // ---- éditeur d'annotation
  function ouvrirEditeur() {
    if (!S.capt || S.annotateur) return;
    S.el.tiroir.inert = true;
    S.annotateur = ouvrirAnnotateur({
      parent: S.el.racine,
      base: S.capt.bitmap,
      etat: S.capt.annot,
      t,
      mod: MOD(),
      onFin: async () => {
        S.annotateur = null;
        if (S.el.tiroir) S.el.tiroir.inert = false;
        try {
          await recalculerCapture();
        } catch {
          /* on garde la capture précédente */
        }
        rendre({ focus: "annoter" });
      },
    });
  }

  // ---- étape 2 : contexte
  const CTX_ICONE = { lot_support: "zip" };
  function rendreContexte() {
    const c = S.el.corps,
      p = S.el.pied,
      b = S.brouillon,
      x = S.ctx;
    c.append(
      titreEtape("etape_2"),
      el("h3", { class: "mlf-h3" }, t("ctx_titre")),
      el("p", { class: "mlf-aide" }, t("ctx_intro")),
    );
    const prep = x.lot.etat === "prep";
    if (!x.liste) {
      /* chargement : quelques millisecondes */
    } else if (!x.liste.length) c.append(el("p", { class: "mlf-sub" }, t("ctx_vide")));
    else {
      c.append(
        el(
          "div",
          { class: "mlf-row" },
          el(
            "button",
            {
              type: "button",
              class: "mlf-btn",
              "data-foc": "tout-cocher",
              disabled: prep,
              onclick: () => cocherTout(true),
            },
            t("ctx_tout_cocher"),
          ),
          el(
            "button",
            {
              type: "button",
              class: "mlf-btn",
              "data-foc": "tout-decocher",
              disabled: prep,
              onclick: () => cocherTout(false),
            },
            t("ctx_tout_decocher"),
          ),
        ),
      );
      c.append(
        el(
          "ul",
          { class: "mlf-ctxliste" },
          x.liste.map((it) => {
            const lot = it.cle === "lot_support";
            const occupe = lot && prep;
            const coche = b.consentements.includes(it.cle) || occupe;
            let detail;
            if (lot) {
              detail = occupe
                ? el(
                    "span",
                    { class: "mlf-chargement", role: "status" },
                    el("span", { class: "mlf-spin", "aria-hidden": "true" }),
                    t("ctx_lot_attente"),
                  )
                : x.lot.etat === "pret" && coche
                  ? el(
                      "span",
                      { class: "mlf-val" },
                      t("ctx_lot_desc", { taille: taille(x.lot.taille) }),
                    )
                  : el("span", { class: "mlf-val" }, t("ctx_lot_avant"));
            } else detail = el("code", { class: "mlf-val" }, it.valeur);
            return el(
              "li",
              { class: "mlf-ctx" + (coche ? " mlf-ctx-on" : "") },
              el(
                "label",
                { class: "mlf-ctx-l" },
                el("input", {
                  type: "checkbox",
                  checked: coche,
                  "data-foc": "ctx-" + it.cle,
                  "aria-busy": occupe ? "true" : null,
                  onchange: (e) =>
                    lot ? basculerLot(e.target.checked) : basculerCle(it.cle, e.target.checked),
                }),
                el(
                  "span",
                  { class: "mlf-ctx-txt" },
                  el(
                    "span",
                    { class: "mlf-ctx-nom" },
                    lot ? icone(CTX_ICONE.lot_support) : null,
                    t("ctx_" + it.cle),
                  ),
                  detail,
                ),
              ),
              lot && x.msg ? el("div", { class: "mlf-ctx-msg" }, message(x.msg)) : null,
            );
          }),
        ),
      );
    }
    p.append(
      el(
        "button",
        {
          type: "button",
          class: "mlf-btn",
          "data-foc": "retour",
          onclick: () => allerA(1, "continuer"),
        },
        t("retour"),
      ),
      el("span", { class: "mlf-grow" }),
      el(
        "button",
        {
          type: "button",
          class: "mlf-btn mlf-primary",
          "data-foc": "continuer",
          disabled: prep,
          onclick: allerApercu,
        },
        t("continuer"),
      ),
    );
  }
  function basculerCle(cle, coche) {
    const l = S.brouillon.consentements,
      i = l.indexOf(cle);
    if (coche && i < 0) l.push(cle);
    else if (!coche && i >= 0) l.splice(i, 1);
    rendre();
  }
  async function basculerLot(coche) {
    const x = S.ctx,
      l = S.brouillon.consentements;
    x.msg = null;
    const jeton = ++x.lot.jeton;
    if (!coche) {
      const i = l.indexOf("lot_support");
      if (i >= 0) l.splice(i, 1);
      core.oublierLotSupport?.();
      x.lot = { etat: "idle", taille: 0, jeton };
      rendre();
      return;
    }
    if (nbPieces() + 1 > PIECES_MAX) {
      x.msg = { texte: t("ctx_lot_pieces") };
      rendreSiEtape(2, { focus: "ctx-lot_support" });
      return;
    }
    x.lot = { etat: "prep", taille: 0, jeton };
    rendreSiEtape(2, { focus: "ctx-lot_support" });
    let r = null;
    try {
      r = await core.preparerLotSupport();
    } catch {
      r = null;
    }
    if (jeton !== x.lot.jeton || S.ctx !== x) return; // la personne a changé d'avis entre-temps
    if (!r?.size) {
      core.oublierLotSupport?.();
      x.lot = { etat: "err", taille: 0, jeton };
      x.msg = { texte: t("ctx_lot_err") };
      rendreSiEtape(2, { focus: "ctx-lot_support" });
      return;
    }
    if (nbPieces() + 1 > PIECES_MAX) {
      core.oublierLotSupport?.();
      x.lot = { etat: "err", taille: 0, jeton };
      x.msg = { texte: t("ctx_lot_pieces") };
      rendreSiEtape(2, { focus: "ctx-lot_support" });
      return;
    }
    if (octets() + r.size > TOTAL_MAX) {
      core.oublierLotSupport?.();
      x.lot = { etat: "err", taille: 0, jeton };
      x.msg = { texte: t("ctx_lot_gros", { taille: taille(TOTAL_MAX) }) };
      rendreSiEtape(2, { focus: "ctx-lot_support" });
      return;
    }
    if (!l.includes("lot_support")) l.push("lot_support");
    x.lot = { etat: "pret", taille: r.size, jeton };
    rendreSiEtape(2, { focus: "ctx-lot_support" });
  }
  async function cocherTout(coche) {
    const l = S.brouillon.consentements;
    if (!coche) {
      l.length = 0;
      core.oublierLotSupport?.();
      S.ctx.lot = { etat: "idle", taille: 0, jeton: S.ctx.lot.jeton + 1 };
      S.ctx.msg = null;
      rendre();
      return;
    }
    for (const it of S.ctx.liste ?? [])
      if (it.cle !== "lot_support" && !l.includes(it.cle)) l.push(it.cle);
    rendre();
    if ((S.ctx.liste ?? []).some((it) => it.cle === "lot_support") && !l.includes("lot_support"))
      await basculerLot(true);
  }

  // ---- étape 3 : aperçu
  async function allerApercu() {
    S.apercu = null;
    S.apercuErreur = null;
    S.etape = 3;
    revoquer("urlApercu");
    rendre({ focus: "etape-titre" });
    try {
      const a = await core.assembler(S.brouillon);
      const probleme = await core.verifier(a);
      if (probleme) S.apercuErreur = { code: probleme };
      else {
        S.apercu = a.apercu;
        const cap = a.fichiers.find((f) => f.role === "capture");
        if (cap) S.urlApercu = urlPng(cap.data);
      }
    } catch {
      S.apercuErreur = { code: null };
    }
    if (S.etape === 3 && S.ouvert) rendre({ focus: "etape-titre" });
  }
  function rendreApercu() {
    const c = S.el.corps,
      p = S.el.pied,
      a = S.apercu;
    c.append(titreEtape("etape_3"));
    if (S.apercuErreur) {
      const code = S.apercuErreur.code;
      c.append(
        el(
          "p",
          { class: "mlf-msg mlf-msg-err", role: "alert" },
          code ? texteVerif(code) : t("apercu_err"),
        ),
      );
      p.append(
        el(
          "button",
          {
            type: "button",
            class: "mlf-btn",
            "data-foc": "retour",
            onclick: () =>
              allerA(
                code === "trop_de_pieces" ||
                  code === "trop_gros" ||
                  code === "titre" ||
                  code === "vide" ||
                  code === "trop_long"
                  ? 1
                  : 2,
                "etape-titre",
              ),
          },
          t("retour"),
        ),
      );
      return;
    }
    if (!a) {
      c.append(el("p", { class: "mlf-sub", role: "status" }, t("apercu_prepare")));
      p.append(
        el(
          "button",
          { type: "button", class: "mlf-btn", "data-foc": "retour", onclick: () => allerA(2) },
          t("retour"),
        ),
      );
      return;
    }
    c.append(
      el("h3", { class: "mlf-h3" }, t("apercu_titre")),
      el("p", { class: "mlf-aide" }, t("apercu_intro")),
    );
    const ligne = (nom, val) =>
      el("div", { class: "mlf-ap-l" }, el("dt", {}, nom), el("dd", {}, val));
    const ctxLignes = Object.entries(a.contexte ?? {}).map(([cle, val]) => {
      if (cle === "lot_support") {
        const f = a.fichiers.find((x) => x.role === "support");
        return ligne(
          t("ctx_lot_support"),
          el("span", { class: "mlf-val" }, `${val.fichier} (${taille(f?.size ?? 0)})`),
        );
      }
      return ligne(t("ctx_" + cle), el("code", { class: "mlf-val" }, String(val)));
    });
    c.append(
      el(
        "div",
        { class: "mlf-card mlf-apercu", role: "group", "aria-label": t("apercu_titre") },
        el(
          "dl",
          { class: "mlf-ap" },
          ligne(
            t("apercu_type"),
            el(
              "span",
              { class: `mlf-pill mlf-${a.type === "bug" ? "red" : "violet"}` },
              t(a.type === "bug" ? "type_bug_court" : "type_wish_court"),
            ),
          ),
          ligne(t("apercu_titre_champ"), el("strong", { class: "mlf-ap-titre" }, a.titre)),
          ligne(
            t("apercu_texte"),
            a.texte
              ? el("span", { class: "mlf-ap-texte" }, a.texte)
              : el("span", { class: "mlf-sub" }, t("apercu_texte_vide")),
          ),
        ),
        S.urlApercu
          ? el(
              "figure",
              { class: "mlf-ap-fig" },
              el("img", { class: "mlf-ap-img", src: S.urlApercu, alt: t("apercu_capture") }),
              el("figcaption", { class: "mlf-sub" }, t("apercu_capture")),
            )
          : null,
        el(
          "div",
          { class: "mlf-ap-sec" },
          el("h4", { class: "mlf-h4" }, t("apercu_contexte")),
          ctxLignes.length
            ? el("dl", { class: "mlf-ap" }, ctxLignes)
            : el("p", { class: "mlf-sub" }, t("apercu_contexte_aucun")),
        ),
        el(
          "div",
          { class: "mlf-ap-sec" },
          el("h4", { class: "mlf-h4" }, t("apercu_fichiers")),
          a.fichiers.length
            ? el(
                "ul",
                { class: "mlf-ap-fichiers" },
                a.fichiers.map((f) =>
                  el(
                    "li",
                    {},
                    icone(f.role === "capture" ? "image" : f.role === "support" ? "zip" : "file"),
                    el("span", { class: "mlf-ell", title: f.name }, f.name),
                    el(
                      "span",
                      { class: "mlf-sub" },
                      `${t(ROLES[f.role] ?? "apercu_role_file")} · ${taille(f.size)}`,
                    ),
                  ),
                ),
              )
            : null,
          el("p", { class: "mlf-ap-total" }, t("apercu_total", { taille: taille(a.totalOctets) })),
        ),
      ),
    );
    c.append(
      el(
        "details",
        { class: "mlf-details" },
        el("summary", { "data-foc": "detail" }, icone("chevron"), t("apercu_detail")),
        el("p", { class: "mlf-aide" }, t("apercu_detail_aide")),
        el(
          "pre",
          { class: "mlf-json", tabindex: "0", role: "region", "aria-label": t("apercu_detail") },
          a.json,
        ),
      ),
    );
    c.append(el("p", { class: "mlf-chiffre" }, icone("lock"), el("span", {}, t("apercu_chiffre"))));
    p.append(
      el(
        "button",
        { type: "button", class: "mlf-btn", "data-foc": "retour", onclick: () => allerA(2) },
        t("retour"),
      ),
      el("span", { class: "mlf-aide mlf-grow mlf-droite" }, t("envoyer_aide")),
      el(
        "button",
        {
          type: "button",
          class: "mlf-btn mlf-primary",
          "data-foc": "envoyer",
          onclick: lancerEnvoi,
        },
        icone("lock"),
        t("envoyer"),
      ),
    );
  }

  // ---- étape 4 : envoi
  async function lancerEnvoi() {
    if (S.envoi?.phase === "cours") return;
    S.annule = false;
    const env = (S.envoi = { phase: "cours", etape: "envoi", essais: null, dernier: 0 });
    S.etape = 4;
    rendre({ focus: "etape-titre" });
    const onEtape = (etape, n) => {
      if (S.annule) throw Object.assign(new Error("annulé"), { code: "annule" });
      env.etape = etape;
      if (typeof n === "number") env.essais = n;
      const m = Date.now();
      if (m - env.dernier > 120 || env.essais === null) {
        env.dernier = m;
        majProgression();
      }
    };
    const travail = core.envoyer(S.brouillon, { onEtape }).then(
      (r) => ({ r }),
      (e) => ({ e }),
    );
    // Annuler : on arrête au prochain point de contrôle (onEtape). Si la requête est déjà en vol et ne répond pas, on rend la main au bout de 2,5 s.
    const abandon = new Promise((fin) => {
      S.abandon = () => setTimeout(() => fin({ abandon: true }), 2500);
    });
    const res = await Promise.race([travail, abandon]);
    S.abandon = null;
    if (res.abandon)
      travail.then(async (x) => {
        if (x.r) await rafraichirListe();
      });
    if (S.envoi !== env) return;
    if (res.abandon) {
      S.envoi = { phase: "annule", incertain: true };
    } else if (res.r) {
      S.envoi = { phase: "ok", simule: !!res.r.simule, tard: S.annule };
      await rafraichirListe();
    } else {
      const e = res.e ?? {};
      if (e.code === "annule") S.envoi = { phase: "annule" };
      else {
        const info = erreurDe(e.code);
        S.envoi = {
          phase: info.action === "coupe" ? "coupe" : "erreur",
          code: e.code,
          action: info.action,
          texte: t(info.cle, {
            delai: formaterDelai(e.retryMs, t),
            code: e.code ?? "?",
            min: e.code === "titre" ? TITRE_MIN : MAX.longueurMin,
            max: e.code === "trop_long" ? MAX.longueurMax : PIECES_MAX,
            taille: taille(TOTAL_MAX),
          }),
        };
        if (info.action === "coupe") {
          await rafraichirDispo();
        }
      }
    }
    if (S.ouvert && S.etape === 4) rendre({ focus: "etape-titre" });
  }
  function majProgression() {
    const n = S.el.etatEnvoi;
    const env = S.envoi;
    if (!n || env?.phase !== "cours") return;
    n.textContent =
      env.etape === "preuve"
        ? env.essais
          ? t("envoi_prepa_essais", { n: env.essais.toLocaleString(langueCourante()) })
          : t("envoi_prepa")
        : t("envoi_en_cours");
    if (S.el.aideEnvoi) S.el.aideEnvoi.hidden = env.etape !== "preuve";
  }
  function rendreEnvoi() {
    const c = S.el.corps,
      p = S.el.pied,
      env = S.envoi ?? { phase: "annule" };
    c.append(titreEtape("etape_4"));
    if (env.phase === "cours") {
      S.el.etatEnvoi = el("p", { class: "mlf-envoi-etat", role: "status" });
      S.el.aideEnvoi = el("p", { class: "mlf-aide", hidden: true }, t("envoi_prepa_aide"));
      c.append(
        el(
          "div",
          { class: "mlf-envoi" },
          el(
            "div",
            { class: "mlf-barre", role: "progressbar", "aria-label": t("envoi_en_cours") },
            el("span", {}),
          ),
          S.el.etatEnvoi,
          S.el.aideEnvoi,
        ),
      );
      majProgression();
      p.append(
        el("span", { class: "mlf-grow" }),
        el(
          "button",
          {
            type: "button",
            class: "mlf-btn",
            "data-foc": "annuler-envoi",
            disabled: S.annule,
            onclick: () => {
              S.annule = true;
              S.abandon?.();
              rendre({ focus: "annuler-envoi" });
            },
          },
          t("envoi_annuler"),
        ),
      );
    } else if (env.phase === "ok") {
      c.append(
        el(
          "div",
          { class: "mlf-fin mlf-fin-ok", role: "status" },
          el("span", { class: "mlf-fin-i", "aria-hidden": "true" }, icone("check")),
          el("h3", { class: "mlf-h3" }, t("ok_titre")),
          el("p", {}, t("ok_texte")),
          env.tard ? el("p", { class: "mlf-sub" }, t("envoi_annule_tard")) : null,
        ),
      );
      p.append(
        el(
          "button",
          { type: "button", class: "mlf-btn", "data-foc": "fermer-fin", onclick: fermer },
          t("fermer"),
        ),
        el("span", { class: "mlf-grow" }),
        el(
          "button",
          {
            type: "button",
            class: "mlf-btn",
            "data-foc": "nouveau-apres",
            onclick: nouveauApresEnvoi,
          },
          t("ok_autre"),
        ),
        el(
          "button",
          {
            type: "button",
            class: "mlf-btn mlf-primary",
            "data-foc": "voir-retours",
            onclick: () => {
              nouveauSansCapture();
              changerOnglet("retours");
            },
          },
          t("ok_voir"),
        ),
      );
    } else if (env.phase === "annule") {
      c.append(
        el(
          "p",
          { class: "mlf-msg mlf-msg-info", role: "status" },
          env.incertain ? t("envoi_annule_incertain") : t("envoi_annule"),
        ),
      );
      p.append(
        el(
          "button",
          {
            type: "button",
            class: "mlf-btn",
            "data-foc": "retour",
            onclick: () => {
              S.envoi = null;
              allerA(3);
            },
          },
          t("retour_apercu"),
        ),
        el("span", { class: "mlf-grow" }),
        el(
          "button",
          {
            type: "button",
            class: "mlf-btn mlf-primary",
            "data-foc": "reessayer",
            onclick: lancerEnvoi,
          },
          t("envoyer"),
        ),
      );
    } else if (env.phase === "coupe") {
      c.append(el("p", { class: "mlf-msg mlf-msg-info", role: "alert" }, env.texte));
      p.append(
        el("span", { class: "mlf-grow" }),
        el(
          "button",
          {
            type: "button",
            class: "mlf-btn mlf-primary",
            "data-foc": "fermer-fin",
            onclick: fermer,
          },
          t("fermer"),
        ),
      );
    } else {
      c.append(
        el("h3", { class: "mlf-h3" }, t("err_titre")),
        el("p", { class: "mlf-msg mlf-msg-err", role: "alert" }, env.texte),
      );
      if (env.action === "redaction")
        p.append(
          el(
            "button",
            {
              type: "button",
              class: "mlf-btn mlf-primary",
              "data-foc": "retour",
              onclick: () => {
                S.envoi = null;
                allerA(1, "titre");
              },
            },
            t("retour_redaction"),
          ),
        );
      else
        p.append(
          el(
            "button",
            {
              type: "button",
              class: "mlf-btn",
              "data-foc": "retour",
              onclick: () => {
                S.envoi = null;
                allerA(3);
              },
            },
            t("retour_apercu"),
          ),
          el("span", { class: "mlf-grow" }),
          el(
            "button",
            {
              type: "button",
              class: "mlf-btn mlf-primary",
              "data-foc": "reessayer",
              onclick: lancerEnvoi,
            },
            t("reessayer"),
          ),
        );
    }
  }
  function nouveauSansCapture() {
    S.envoi = null;
    S.etape = 1;
    reinitialiserBrouillon();
  }
  async function nouveauApresEnvoi() {
    nouveauSansCapture();
    S.onglet = "nouveau";
    await prendreCapture();
    rendre({ focus: "titre" });
  }

  // ---- Mes retours
  function rendreListe() {
    const c = S.el.corps,
      p = S.el.pied;
    const nonLus = new Set(
      S.liste.filter((f) => f.unread && S.lus[f.id] !== signature(f)).map((f) => f.id),
    );
    c.append(
      el(
        "div",
        { class: "mlf-row mlf-liste-tete" },
        el(
          "button",
          {
            type: "button",
            class: "mlf-btn",
            "data-foc": "verifier",
            disabled: S.releve === "cours",
            onclick: () => releve(true),
          },
          icone("refresh"),
          S.releve === "cours" ? t("liste_verification") : t("liste_verifier"),
        ),
        S.releve === "hors"
          ? el("span", { class: "mlf-sub", role: "status" }, t("liste_hors_ligne"))
          : S.releve === "ok"
            ? el("span", { class: "mlf-sub", role: "status" }, t("liste_a_jour"))
            : null,
      ),
    );
    if (!S.liste.length) c.append(el("p", { class: "mlf-vide" }, t("liste_vide")));
    const cur = version();
    const ul = el("ul", { class: "mlf-items" });
    for (const f of [...S.liste].reverse()) {
      const st = f.status || "sent",
        rep = f.replies ?? [];
      let meta = t("envoye_le", { d: dateCourte(f.createdAt) });
      if (st === "sent") meta += " · " + t("pas_lu");
      else if (rep.length)
        meta += " · " + (rep.length === 1 ? t("reponses_1") : t("reponses_n", { n: rep.length }));
      const carte = el(
        "li",
        { class: "mlf-item" + (nonLus.has(f.id) ? " mlf-unread" : "") },
        el(
          "div",
          { class: "mlf-row mlf-nowrap" },
          el(
            "span",
            { class: `mlf-pill mlf-${f.type === "bug" ? "red" : "violet"}` },
            t(f.type === "bug" ? "type_bug_court" : "type_wish_court"),
          ),
          el("span", { class: "mlf-it-t mlf-grow", title: f.title }, f.title),
          el("span", { class: `mlf-pill mlf-${ETATS[st] ?? "blue"}` }, t("st_" + st)),
        ),
        el(
          "p",
          { class: "mlf-sub" },
          nonLus.has(f.id) ? el("span", { class: "mlf-sr" }, t("non_lu") + ". ") : null,
          meta,
        ),
      );
      if (f.fixedIn) {
        const inst = cur && comparerVersions(cur, f.fixedIn) >= 0;
        carte.append(
          el(
            "p",
            { class: "mlf-sub" },
            t("corrige_dans", { v: f.fixedIn }),
            inst ? [" · ", el("span", { class: "mlf-ok" }, t("installee"), icone("check"))] : null,
          ),
        );
      }
      for (const r of rep) {
        const q = el(
          "blockquote",
          { class: "mlf-quote" },
          el("div", { class: "mlf-who" }, `${r.from || devNom()} · ${dateCourte(r.at)}`),
        );
        if (r.text) q.append(el("div", { class: "mlf-quote-t" }, r.text)); // textContent : le texte vient du réseau
        for (const src of r.images ?? []) {
          if (!IMAGE_RE.test(src)) continue;
          const img = el("img", { class: "mlf-rimg", alt: "" });
          img.src = src;
          q.append(
            el(
              "button",
              {
                type: "button",
                class: "mlf-rimg-b",
                "aria-label": t("image_agrandir"),
                onclick: (e) => ouvrirLightbox(src, e.currentTarget),
              },
              img,
            ),
          );
        }
        carte.append(q);
      }
      ul.append(carte);
    }
    c.append(ul);
    p.append(el("span", { class: "mlf-aide" }, t("liste_pied")));
    if (nonLus.size) marquerLus();
  }

  function ouvrirLightbox(src, declencheur) {
    const img = el("img", { class: "mlf-big", alt: "" });
    img.src = src;
    const fin = el(
      "button",
      {
        type: "button",
        class: "mlf-round mlf-lb-x",
        "aria-label": t("image_fermer"),
        title: t("image_fermer"),
        onclick: fermerLightbox,
      },
      icone("close"),
    );
    const lb = el(
      "div",
      {
        class: "mlf-lightbox",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": t("image_agrandir"),
        onclick: (e) => {
          if (e.target === lb) fermerLightbox();
        },
      },
      img,
      fin,
    );
    lb._retour = declencheur;
    S.lightbox = lb;
    S.el.racine.append(lb);
    S.el.tiroir.inert = true;
    fin.focus();
  }
  function fermerLightbox() {
    const lb = S.lightbox;
    if (!lb) return;
    S.lightbox = null;
    lb.remove();
    if (S.el.tiroir) S.el.tiroir.inert = false;
    lb._retour?.focus?.();
  }

  // ---------------------------------------------------------------- démarrage
  const pret = (async () => {
    const actif = await lire("actif");
    S.utilisateur = actif === undefined || actif === null ? true : !!actif;
    S.lus = (await lire("lus")) ?? {};
    S.coupe = !!(await lire("distant_coupe"));
    await rafraichirListe();
    S.pretOk = true;
    appliquerEtat();
    emettre();
  })();

  function detruire() {
    S.detruit = true;
    debrancher();
    fermer();
    demonterBouton();
    S.capt?.bitmap?.close?.();
    revoquer("urlVignette");
    revoquer("urlApercu");
  }

  return {
    ouvrir,
    fermer,
    basculer,
    activer,
    estActif,
    estDisponible: disponible,
    nonLus: () => S.nonLus,
    monterBouton,
    texte: (cle, vars) => t(cle, vars),
    estOuvert: () => S.ouvert,
    detruire,
    pret,
    /** À appeler quand la langue de l'hôte change : remet les textes du bouton et du panneau à jour. */
    rafraichir: () => {
      majBouton();
      if (S.ouvert) rendre();
    },
  };
}
