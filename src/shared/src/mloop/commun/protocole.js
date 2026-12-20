// Protocole mLOOP pour mORTEX : constantes, empreinte de contenu, chaîne signée, corps d'envoi.
// Aucune dépendance : tourne dans un Worker Cloudflare, dans Node 20+ (CLI, MCP, tests) et dans le renderer d'Electron.
// Référence : PROTOCOLE.md.

export const PROTOCOLE = "mloop-mortex-v1";
export const APP_ID = "mortex";
export const CLIENT_ID = "mortex-public";

/** Plafonds par défaut. Le relais peut les resserrer par variables d'environnement, jamais les élargir au-delà de ces bornes. */
export const MAX = Object.freeze({
  corps: 8 * 1024 * 1024, // octets, corps complet d'un envoi (le plan gratuit de Cloudflare laisse 10 ms de calcul par requête : un SHA-256 de 8 Mo en prend environ 4)
  partie: 6 * 1024 * 1024, // octets, une pièce (le chiffrement y ajoute 96 octets)
  pieces: 5, // capture annotée comprise
  meta: 256 * 1024, // octets, le JSON chiffré du retour
  stamp: 2048, // octets, le tampon en clair
  octetsParJour: 30 * 1024 * 1024, // par installation
  longueurMin: 10, // caractères (titre + texte), après normalisation
  longueurMax: 12000,
  fenetreHorloge: 300, // secondes d'écart toléré entre l'horloge du client et celle du relais
});

export const RE = Object.freeze({
  iid: /^[A-Za-z0-9_-]{22}$/, // 16 octets de SHA-256 en base64url
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  clePublique: /^[A-Za-z0-9_-]{87}$/, // point P-256 non compressé, 65 octets
  signature: /^[A-Za-z0-9_-]{86}$/, // r‖s, 64 octets
  empreinte: /^[A-Za-z0-9_-]{22}$/,
  partie: /^(stamp|meta|f[0-4])$/,
  id: /^[A-Za-z0-9_-]{1,64}$/,
});

export const enc = new TextEncoder();
export const dec = new TextDecoder();

export function b64url(bytes) {
  const b = new Uint8Array(bytes);
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000)
    s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function unb64url(str) {
  const s = String(str).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "===".slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export const hex = (bytes) =>
  [...new Uint8Array(bytes)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const sha256 = async (data) =>
  new Uint8Array(
    await globalThis.crypto.subtle.digest(
      "SHA-256",
      typeof data === "string" ? enc.encode(data) : data,
    ),
  );
export const sha256hex = async (data) => hex(await sha256(data));

/** Texte ramené à une forme comparable : NFKC, minuscules, espaces réduits. */
export function normaliser(texte) {
  return String(texte ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Longueur et empreinte déclarées dans le tampon : le relais ne voit jamais le texte, il ne juge que ces deux valeurs. */
export async function empreinteContenu(titre, texte) {
  const norm = normaliser(titre) + "\n" + normaliser(texte);
  return {
    len: [...norm.replace(/\s+/g, "")].length,
    fp: b64url((await sha256("mloop-mortex-fp1\n" + norm)).subarray(0, 16)),
  };
}

/**
 * Chaîne que l'installation signe. Elle lie la méthode, le chemin (requête comprise), l'installation, l'heure,
 * l'identifiant du retour et l'empreinte du corps : rejouer une requête ailleurs ou modifier le corps casse la signature.
 */
export function chaineSignee({ methode, chemin, iid, temps, id = "-", corpsSha = "" }) {
  return [PROTOCOLE, String(methode).toUpperCase(), chemin, iid, String(temps), id, corpsSha].join(
    "\n",
  );
}

/** Corps d'un envoi : [u32 nom][nom][u32 taille][octets]… (même découpage que mLOOP v1). */
export function packParts(parts) {
  const chunks = [];
  let size = 0;
  for (const { name, data } of parts) {
    const n = enc.encode(name),
      h1 = new Uint8Array(4),
      h2 = new Uint8Array(4);
    new DataView(h1.buffer).setUint32(0, n.length);
    new DataView(h2.buffer).setUint32(0, data.length);
    chunks.push(h1, n, h2, data);
    size += 8 + n.length + data.length;
  }
  const out = new Uint8Array(size);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

/** Lit le corps d'un envoi. Lève une Error au message court si le découpage n'est pas valide. */
export function parseParts(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const parts = [],
    vus = new Set();
  let o = 0;
  while (o < u.length) {
    if (o + 4 > u.length) throw new Error("tronqué");
    const nl = v.getUint32(o);
    o += 4;
    if (nl < 1 || nl > 8 || o + nl + 4 > u.length) throw new Error("nom invalide");
    const name = dec.decode(u.subarray(o, o + nl));
    o += nl;
    if (!RE.partie.test(name)) throw new Error("partie inconnue");
    if (vus.has(name)) throw new Error("partie en double");
    vus.add(name);
    const len = v.getUint32(o);
    o += 4;
    if (o + len > u.length) throw new Error("tronqué");
    parts.push({ name, data: u.subarray(o, o + len) });
    o += len;
  }
  return parts;
}

/** Une enveloppe chiffrée commence par « ML1 » et fait au moins 96 octets (3 + 65 + 12 + 16). */
export const estEnveloppe = (u) =>
  u.length >= 96 && u[0] === 0x4d && u[1] === 0x4c && u[2] === 0x31;
