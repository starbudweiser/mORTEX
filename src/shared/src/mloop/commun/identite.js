// Identité d'une installation : paire ECDSA P-256 (signature des messages) + paire ECDH P-256 (déchiffrement des réponses).
// iid = 16 premiers octets de SHA-256(clé publique de signature), en base64url (22 caractères) : le relais le recalcule.
import { generateKeyPair } from "./mloop-crypto.js";
import { b64url, unb64url, sha256, enc } from "./protocole.js";

const subtle = globalThis.crypto.subtle;
const SIG = { name: "ECDSA", namedCurve: "P-256" };
const HACHAGE = { name: "ECDSA", hash: "SHA-256" };

export async function iidDe(clePubliqueB64) {
  return b64url((await sha256(unb64url(clePubliqueB64))).subarray(0, 16));
}

/** Crée l'identité d'une installation. À ne faire qu'une fois : la ranger dans un stockage protégé. */
export async function genererIdentite() {
  const sig = await subtle.generateKey(SIG, true, ["sign", "verify"]);
  const sigPub = b64url(await subtle.exportKey("raw", sig.publicKey));
  const sigPriv = await subtle.exportKey("jwk", sig.privateKey);
  const rep = await generateKeyPair(); // clé de réponse : { publicRaw, privateJwk }
  return {
    v: 1,
    iid: await iidDe(sigPub),
    sigPub,
    sigPriv,
    cle: rep.publicRaw,
    clePriv: rep.privateJwk,
  };
}

/** Signe `message` (chaîne) ; retourne r‖s (64 octets) en base64url. */
export async function signer(sigPrivJwk, message) {
  const k = await subtle.importKey("jwk", sigPrivJwk, SIG, false, ["sign"]);
  return b64url(await subtle.sign(HACHAGE, k, enc.encode(message)));
}

export async function verifier(sigPubB64, message, signatureB64) {
  try {
    const k = await subtle.importKey("raw", unb64url(sigPubB64), SIG, false, ["verify"]);
    return await subtle.verify(HACHAGE, k, unb64url(signatureB64), enc.encode(message));
  } catch {
    return false;
  }
}
