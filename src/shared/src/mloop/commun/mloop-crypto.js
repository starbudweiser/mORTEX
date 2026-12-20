// Enveloppe mLOOP v1 : ECDH P-256 éphémère → HKDF-SHA256 → AES-256-GCM (voir kit/PROTOCOLE.md).
// Marche dans les WebView (WKWebView, WebView2) et dans Node 20+ (crypto.subtle global).
const subtle = globalThis.crypto.subtle;
const MAGIC = [0x4d, 0x4c, 0x31]; // "ML1"
const INFO = new TextEncoder().encode("mloop-v1");

export function b64urlEncode(bytes) {
  const b = new Uint8Array(bytes);
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000)
    s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function b64urlDecode(str) {
  const s = str.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "===".slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const ALG = { name: "ECDH", namedCurve: "P-256" };

export async function generateKeyPair() {
  const kp = await subtle.generateKey(ALG, true, ["deriveBits"]);
  return {
    publicRaw: b64urlEncode(await subtle.exportKey("raw", kp.publicKey)),
    privateJwk: await subtle.exportKey("jwk", kp.privateKey),
  };
}

export const importPublic = (b64) => subtle.importKey("raw", b64urlDecode(b64), ALG, true, []);
export const importPrivate = (jwk) => subtle.importKey("jwk", jwk, ALG, false, ["deriveBits"]);

async function aesKey(privateKey, publicKey, ephRaw, usage) {
  const secret = await subtle.deriveBits({ name: "ECDH", public: publicKey }, privateKey, 256);
  const ikm = await subtle.importKey("raw", secret, "HKDF", false, ["deriveKey"]);
  return subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: ephRaw, info: INFO },
    ikm,
    { name: "AES-GCM", length: 256 },
    false,
    [usage],
  );
}

/** Chiffre `data` (Uint8Array | string) pour la clé publique `recipientB64`. */
export async function seal(recipientB64, data) {
  const plain = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  const recipient = await importPublic(recipientB64);
  const eph = await subtle.generateKey(ALG, true, ["deriveBits"]);
  const ephRaw = new Uint8Array(await subtle.exportKey("raw", eph.publicKey));
  const key = await aesKey(eph.privateKey, recipient, ephRaw, "encrypt");
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, plain));
  const out = new Uint8Array(3 + 65 + 12 + ct.length);
  out.set(MAGIC, 0);
  out.set(ephRaw, 3);
  out.set(nonce, 68);
  out.set(ct, 80);
  return out;
}

/** Déchiffre une enveloppe avec la clé privée (JWK ou CryptoKey). */
export async function open(privateKey, envelope) {
  const e = new Uint8Array(envelope);
  if (e.length < 96 || e[0] !== MAGIC[0] || e[1] !== MAGIC[1] || e[2] !== MAGIC[2])
    throw new Error("enveloppe invalide");
  const priv = privateKey instanceof CryptoKey ? privateKey : await importPrivate(privateKey);
  const ephRaw = e.slice(3, 68);
  const eph = await subtle.importKey("raw", ephRaw, ALG, false, []);
  const key = await aesKey(priv, eph, ephRaw, "decrypt");
  return new Uint8Array(
    await subtle.decrypt({ name: "AES-GCM", iv: e.slice(68, 80) }, key, e.slice(80)),
  );
}

/** Corps d'un envoi : [u32 nom][nom][u32 taille][octets]… */
export function packParts(parts) {
  const enc = new TextEncoder();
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
