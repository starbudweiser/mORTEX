// Preuve de travail légère (hashcash) exigée d'une installation qui s'enregistre.
// Défi : le relais émet { seed, exp, bits } sans rien stocker : seed = HMAC(secret, "pow1|iid|exp|bits").
// Réponse : un compteur tel que SHA-256(seed ":" iid ":" compteur) commence par `bits` bits à zéro.
import { enc, sha256 } from "./protocole.js";

export const zerosEnTete = (h) => {
  let n = 0;
  for (const o of h) {
    if (o === 0) {
      n += 8;
      continue;
    }
    n += Math.clz32(o) - 24;
    break;
  }
  return n;
};
const entree = (seed, iid, compteur) => enc.encode(`${seed}:${iid}:${compteur}`);

export async function verifierPow({ seed, iid, compteur, bits }) {
  if (
    !Number.isInteger(compteur) ||
    compteur < 0 ||
    !Number.isInteger(bits) ||
    bits < 1 ||
    bits > 32
  )
    return false;
  return zerosEnTete(await sha256(entree(seed, iid, compteur))) >= bits;
}

/**
 * Cherche le compteur. `hashSync` (octets → octets) accélère nettement le calcul quand il existe
 * (node:crypto dans le CLI, le processus principal d'Electron) ; sinon SHA-256 de WebCrypto, par lots.
 * `signal` et `onProgres(essais)` permettent d'annuler et d'afficher l'avancement.
 */
export async function resoudrePow({
  seed,
  iid,
  bits,
  hashSync,
  signal,
  onProgres,
  maxEssais = 2 ** 30,
}) {
  if (hashSync) {
    for (let c = 0; c < maxEssais; c++) {
      if (zerosEnTete(hashSync(entree(seed, iid, c))) >= bits) return c;
      if ((c & 0x3fff) === 0x3fff) {
        if (signal?.aborted) throw new Error("annulé");
        onProgres?.(c);
        await new Promise((r) => setTimeout(r, 0)); // laisse respirer la boucle d'événements
      }
    }
    throw new Error("preuve introuvable");
  }
  const LOT = 512;
  for (let c = 0; c < maxEssais; c += LOT) {
    if (signal?.aborted) throw new Error("annulé");
    const hs = await Promise.all(
      Array.from({ length: LOT }, (_, i) => sha256(entree(seed, iid, c + i))),
    );
    for (let i = 0; i < LOT; i++) if (zerosEnTete(hs[i]) >= bits) return c + i;
    onProgres?.(c + LOT);
  }
  throw new Error("preuve introuvable");
}
