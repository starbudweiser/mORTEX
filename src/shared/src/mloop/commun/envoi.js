import { signer } from "./identite.js";
// Construction et envoi d'un retour : tampon en clair, parties chiffrées, signature de l'installation, preuve de travail.
// Utilisé par le module d'appli, par les essais et par la CLI (pour les réponses de test). Aucune dépendance.
import { seal } from "./mloop-crypto.js";
import { resoudrePow } from "./pow.js";
import {
  MAX,
  CLIENT_ID,
  enc,
  sha256hex,
  chaineSignee,
  empreinteContenu,
  packParts,
} from "./protocole.js";

/** En-têtes signés d'une requête (retour, relève des réponses, accusé). `corps` : octets déjà finalisés. */
export async function enTetesSignes(
  identite,
  { methode, chemin, corps = new Uint8Array(0), id = "-", temps },
) {
  const t = temps ?? Math.floor(Date.now() / 1000);
  const sig = await signer(
    identite.sigPriv,
    chaineSignee({
      methode,
      chemin,
      iid: identite.iid,
      temps: t,
      id,
      corpsSha: await sha256hex(corps),
    }),
  );
  return {
    "X-Mloop-Install": identite.iid,
    "X-Mloop-Key": identite.sigPub,
    "X-Mloop-Time": String(t),
    "X-Mloop-Sig": sig,
  };
}

/** Le `meta` tel qu'il sera chiffré : le retour de l'utilisateur, l'identité de l'installation et la liste des pièces. */
export function metaFinale({ identite, meta, fichiers = [], id }) {
  return {
    ...meta,
    v: 1,
    id,
    install: { id: identite.iid, key: identite.cle, sig: identite.sigPub },
    files: fichiers.map((f, i) => ({
      part: "f" + i,
      name: f.name,
      mime: f.mime,
      size: f.data.length,
      role: f.role,
    })),
  };
}

/**
 * Assemble le corps d'un retour.
 * `meta` : objet JSON du retour (chiffré pour le développeur). `fichiers` : [{ name, mime, role, data: Uint8Array }].
 * Le tampon en clair ne porte que l'empreinte du texte, sa longueur, l'heure et le nombre de pièces.
 */
export async function construireRetour({
  identite,
  devKey,
  meta,
  fichiers = [],
  id,
  temps,
  appVersion,
}) {
  if (fichiers.length > MAX.pieces)
    throw Object.assign(new Error("trop de pièces"), { code: "trop_de_pieces" });
  const { len, fp } = await empreinteContenu(meta.title, meta.text);
  const stamp = {
    v: 1,
    id,
    iid: identite.iid,
    t: temps,
    n: fichiers.length,
    len,
    fp,
    hp: 0,
    ...(appVersion ? { app: String(appVersion).slice(0, 24) } : {}),
  };
  const m = metaFinale({ identite, meta, fichiers, id });
  const parts = [
    { name: "stamp", data: enc.encode(JSON.stringify(stamp)) },
    { name: "meta", data: await seal(devKey, JSON.stringify(m)) },
  ];
  for (let i = 0; i < fichiers.length; i++)
    parts.push({ name: "f" + i, data: await seal(devKey, fichiers[i].data) });
  return { corps: packParts(parts), stamp, meta: m };
}

const erreur = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

/**
 * Envoi complet. Si le relais demande une preuve de travail (428), la résout puis renvoie une seule fois.
 * `cfg` : { relay, token, devKey }. `resoudre({seed, iid, bits}) → compteur` : par défaut le solveur de WebCrypto.
 */
export async function envoyerRetour({
  cfg,
  identite,
  meta,
  fichiers,
  id = crypto.randomUUID(),
  fetchImpl = globalThis.fetch,
  resoudre,
  maintenant = () => Date.now(),
  onEtape,
  appVersion,
}) {
  const relay = cfg.relay.replace(/\/+$/, "");
  let pow = null;
  for (let essai = 0; essai < 2; essai++) {
    const temps = Math.floor(maintenant() / 1000);
    const { corps } = await construireRetour({
      identite,
      devKey: cfg.devKey,
      meta,
      fichiers,
      id,
      temps,
      appVersion,
    });
    const entetes = {
      Authorization: `Bearer ${CLIENT_ID}.${cfg.token}`,
      "X-Feedback-Id": id,
      "Content-Type": "application/octet-stream",
      ...(await enTetesSignes(identite, {
        methode: "POST",
        chemin: "/v1/feedback",
        corps,
        id,
        temps,
      })),
      ...(pow ? { "X-Mloop-Pow": `${pow.exp}.${pow.bits}.${pow.compteur}` } : {}),
    };
    onEtape?.("envoi");
    let r;
    try {
      r = await fetchImpl(relay + "/v1/feedback", {
        method: "POST",
        headers: entetes,
        body: corps,
      });
    } catch {
      throw erreur("reseau", "relais injoignable");
    }
    const j = await r.json().catch(() => null);
    if (r.status === 428 && j?.pow && essai === 0) {
      onEtape?.("preuve");
      const compteur = await (resoudre ?? ((d) => resoudrePow(d)))({
        seed: j.pow.seed,
        iid: identite.iid,
        bits: j.pow.bits,
      });
      pow = { exp: j.pow.exp, bits: j.pow.bits, compteur };
      continue;
    }
    if (r.ok && j?.ok === true)
      return { ok: true, id, trust: j.trust ?? null, doublonRecu: !!j.duplicate };
    // Le relais confirme par { ok: true } : toute autre réponse 2xx (portail captif, proxy) ne vaut pas envoi.
    throw erreur(
      j?.code ?? (r.status === 401 || r.status === 403 ? "refus" : "reseau"),
      j?.error ?? `réponse ${r.status}`,
      { status: r.status, retryMs: j?.retryMs, enabled: j?.enabled },
    );
  }
  throw erreur("preuve", "preuve de travail refusée");
}
