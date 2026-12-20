# Protocole mLOOP pour mORTEX, v1

Dérivé de mLOOP v1 (Vector Broidery Pro). L'enveloppe chiffrée est identique octet pour octet. Ce qui change : une identité signée par installation, un tampon en clair pour l'anti-spam, une preuve de travail, des routes d'administration pour la quarantaine. Le relais ne voit jamais le titre, le texte, la capture ni les pièces.

|                            | mLOOP pour mORTEX                         | Vector Broidery Pro                      |
| -------------------------- | ----------------------------------------- | ---------------------------------------- |
| `appId` / `clientId`       | `mortex` / `mortex-public`                | `vector-broidery-pro` / `clement-design` |
| Relais, boîte de réception | `mloop-mortex-relais`, KV et Garde à part | `mloop-relais`                           |
| Clés du développeur        | paire P-256 propre à ce projet            | paire propre à l'autre projet            |

## Clés et identité

- **Développeur.** Une paire P-256. La privée vit dans le Trousseau du Mac (service `mloop-mortex`, compte `cle-developpeur`), jamais dans le relais ni dans l'appli. La publique est dans `feedback.config.json` (`devKey`).
- **Installation.** Créée au premier lancement, rangée dans un stockage protégé (`safeStorage` d'Electron) :
    - une paire ECDSA P-256 d'identité (`sigPub`, `sigPriv`) ;
    - une paire ECDH P-256 pour lire les réponses (`cle`, `clePriv`) ;
    - `iid` = 16 premiers octets de SHA-256(`sigPub` brute), en base64url (22 caractères). Le relais le recalcule : on ne choisit pas son identifiant.
- Clés publiques : point non compressé brut, 65 octets, base64url sans `=` (87 caractères). Signatures : `r‖s`, 64 octets, base64url (86 caractères).

## Enveloppe `seal(destinataire, données)`

Inchangée : clé éphémère ECDH P-256, `secret` = coordonnée x, `clé` = HKDF-SHA256 (salt = clé publique éphémère, info = `"mloop-v1"`), AES-256-GCM, nonce 12 octets. Octets : `"ML1"` ‖ éphémère (65) ‖ nonce (12) ‖ chiffré ‖ étiquette (16). Le relais vérifie seulement la forme (3 octets de tête, 96 octets au moins) : il refuse tout ce qui n'est pas une enveloppe, ce qui l'empêche de servir de dépôt de fichiers.

## Configuration du module : `feedback.config.json`

```json
{
    "v": 1,
    "enabled": true,
    "relay": "https://….workers.dev",
    "clientId": "mortex-public",
    "appId": "mortex",
    "token": "<base64url>",
    "devKey": "<clé publique>",
    "devName": "Stéphan"
}
```

Le jeton est `HMAC-SHA256(HMAC_SECRET, clientId)`. Il est dans l'appli, donc public : voir `MENACES.md`. Il sert de filtre et de coupe-circuit (on peut le révoquer), jamais de protection.

## Requêtes signées

Toute requête d'une installation (`POST /v1/feedback`, `GET /v1/updates`, `POST /v1/updates/ack`) porte :

| En-tête           | Contenu                                                |
| ----------------- | ------------------------------------------------------ |
| `Authorization`   | `Bearer mortex-public.<jeton>`                         |
| `X-Mloop-Install` | `iid`                                                  |
| `X-Mloop-Key`     | `sigPub` (le relais vérifie `iid` = hash de cette clé) |
| `X-Mloop-Time`    | secondes Unix ; écart toléré : 300 s                   |
| `X-Mloop-Sig`     | signature ECDSA-SHA256 de la chaîne ci-dessous         |

Chaîne signée, séparée par des retours à la ligne : `mloop-mortex-v1`, méthode, chemin avec la requête, `iid`, heure, identifiant du retour (`-` hors envoi), SHA-256 hexadécimal du corps. Modifier le corps, le chemin ou l'identifiant, ou rejouer ailleurs, casse la signature.

## Envoi : `POST /v1/feedback`

En-tête `X-Feedback-Id: <UUID>`, `Content-Length` obligatoire. Corps : suite de parties `[u32 BE longueur du nom][nom][u32 BE longueur][octets]`, noms `stamp`, `meta`, `f0`…`f4`, sans doublon.

- **`stamp`** (clair, 2 Ko au plus) : `{ "v":1, "id":<UUID>, "iid":…, "t":<heure>, "n":<nombre de pièces>, "len":<caractères de titre+texte>, "fp":<empreinte>, "hp":0, "app":"3.0.1" }`.
    - `fp` = base64url des 16 premiers octets de SHA-256(`"mloop-mortex-fp1\n"` ‖ titre normalisé ‖ `"\n"` ‖ texte normalisé). Normalisé : NFKC, minuscules, espaces réduits.
    - `len` : caractères sans espaces, de 10 à 12 000.
    - `hp` : champ réservé, toujours 0 (le pot de miel du formulaire est côté module).
    - Le relais ne juge que ces déclarations. Le développeur les revérifie à la relève : `fp` et `len` recalculés sur le texte déchiffré. Une différence marque le retour `declaration_fausse`.
- **`meta`** (enveloppe) : JSON du retour.
    ```json
    {
        "v": 1,
        "id": "<UUID>",
        "type": "bug|wish",
        "title": "…",
        "text": "…",
        "createdAt": "ISO-8601",
        "app": { "id": "mortex" },
        "contexte": {
            "version": "3.0.1",
            "page": "Mods",
            "zoom": "1.1",
            "systeme": "macOS 27.2",
            "langue": "fr",
            "lot_support": { "fichier": "support.zip", "caviarde": true }
        },
        "consentements": ["lot_support", "page", "version", "zoom"],
        "install": { "id": "<iid>", "key": "<cle ECDH>", "sig": "<sigPub>" },
        "files": [
            {
                "part": "f0",
                "name": "capture.png",
                "mime": "image/png",
                "size": 123456,
                "role": "capture|support|file"
            }
        ]
    }
    ```
    `contexte` ne contient que les éléments cochés par la personne. Rien n'est joint d'office.
- **`f0`…`f4`** (enveloppes) : capture annotée en premier (`capture`), lot de support caviardé (`support`), autres pièces (`file`).

Réponse : `{ "ok":true, "enabled":true, "trust":"non_verifie|verifie" }`. Un renvoi du même identifiant de retour reçoit `{ "ok":true, "duplicate":true }` sans rien recompter.

## Installation nouvelle : preuve de travail

Une installation inconnue du relais doit prouver un petit travail avant d'être enregistrée.

1. Première tentative sans preuve : `428` avec `{ "code":"preuve", "pow": { "seed", "exp", "bits" } }`. On peut aussi demander le défi avant : `GET /v1/challenge?install=<iid>` (jeton seulement).
2. `seed` = `HMAC(POW_SECRET, "pow1|iid|exp|bits")` : le relais ne stocke rien, le défi est lié à l'`iid`, expire (10 min) et fixe sa difficulté.
3. Le client cherche `compteur` tel que SHA-256(`seed:iid:compteur`) commence par `bits` bits à zéro, puis renvoie avec `X-Mloop-Pow: <exp>.<bits>.<compteur>`.
4. Difficulté : 20 bits par défaut (environ 0,25 s à 1 s sur un Mac, 4 s avec WebCrypto seul), +1 ou +2 bits si les inscriptions de la dernière heure dépassent le seuil (`SURGE_REG_HOUR`).

Une fois enregistrée (`inst/<iid>.json`), l'installation n'a plus de preuve à fournir.

## Ordre des contrôles d'un envoi

Du moins coûteux au plus sélectif, tout avant la première écriture :

1. Relais configuré (sinon 503), jeton embarqué, module non coupé. 2. `Content-Length` présent et sous 8 Mo. 3. Adresse (hachée, salée) : liste de blocage, filtre en mémoire, Rate Limiting de Cloudflare. 4. Corps lu, signature vérifiée, heure dans la fenêtre. 5. Installation bloquée ? Retour déjà reçu (acquitté sans recompter) ? Préfiltre en mémoire par installation. 6. Forme : parties connues, enveloppes, 5 pièces, 6 Mo par pièce, tampon cohérent, texte ni vide ni démesuré. 7. Installation nouvelle : preuve de travail, vérifiée sans état. 8. À partir d'ici seulement, les compteurs de la Garde : adresse (10 requêtes par minute, 30 envois par jour), nouvelles installations (5 par jour et par adresse), installation (1 retour par minute, 5 par jour, 20 si vérifiée, 30 Mo par jour). 9. Doublon : même `fp` reçu de n'importe qui sous 24 h, de la même installation sous 7 jours. 10. Disjoncteur : 60 retours par jour au plus venant d'installations non vérifiées. 11. Écriture.

| Code                                            | HTTP      | Sens                                                  |
| ----------------------------------------------- | --------- | ----------------------------------------------------- |
| `jeton`                                         | 401       | jeton absent, faux ou révoqué                         |
| `signature`                                     | 401       | identité absente, incohérente ou signature fausse     |
| `horloge`                                       | 400       | horloge du Mac décalée de plus de 5 minutes           |
| `corps`                                         | 400 / 411 | découpage, tampon ou enveloppe invalide               |
| `preuve`                                        | 428       | preuve de travail requise (le corps porte le défi)    |
| `vide`                                          | 422       | texte trop court                                      |
| `trop_gros`, `trop_de_pieces`                   | 413       | plafonds de taille ou de pièces                       |
| `limite_minute`, `limite_jour`, `limite_octets` | 429       | plafonds de l'installation (`retryMs`, `Retry-After`) |
| `limite_ip`, `limite_inscriptions`              | 429       | plafonds de l'adresse                                 |
| `saturation`                                    | 429       | disjoncteur des installations non vérifiées           |
| `doublon`                                       | 409       | même texte déjà reçu                                  |
| `bloque`, `coupe`                               | 403       | installation, adresse ou module bloqué                |
| `interne`                                       | 503       | échec fermé (Garde indisponible, erreur)              |

## Quarantaine

Une installation vient d'être enregistrée : état `unverified`. Ses retours arrivent « non vérifiés » (`trust: "non_verifie"`). Ils se lisent et se classent ; aucun envoi, aucune clôture avec message, aucune publication ne part pour eux. Seul le développeur, en ligne de commande, passe une installation à `verified`. Alors la confiance s'applique à tous ses retours, y compris les anciens.

## Réponses : `GET /v1/updates?install=<iid>` et `POST /v1/updates/ack`

Requêtes signées par l'installation. `install` doit être l'`iid` signataire : une autre installation, ou le jeton seul, ne lit ni n'acquitte rien (mLOOP v1 acceptait le jeton seul). Réponse : `{ "enabled":true, "items":[{ "id", "data":"<enveloppe en base64>" }] }`. Chaque enveloppe est `seal(cle de l'installation, JSON)` : `{ "v":1, "fb":<UUID>, "at":…, "status":"new|wip|done|refused", "text":…, "fixedIn":"3.0.1", "from":"Stéphan" }`. Acquittement : `{ "install":"<iid>", "ids":[…] }` ; le relais efface. `enabled:false` : installation bloquée ou module coupé, le module se masque.

## Administration (jeton du développeur, secret du Worker)

| Requête                                                            | Effet                                                                     |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `GET /v1/admin/inbox`                                              | retours complets : `iid`, `fb`, `at`, `parts`, `stamp`, `status`, `trust` |
| `GET /v1/admin/part/<iid>/<fb>/<partie>`                           | octets d'une partie chiffrée                                              |
| `DELETE /v1/admin/feedback/<iid>/<fb>`                             | efface après relève                                                       |
| `POST /v1/admin/message/<iid>`                                     | dépose une réponse (enveloppe brute)                                      |
| `GET /v1/admin/installs[?status=]` · `GET /v1/admin/install/<iid>` | installations connues                                                     |
| `POST /v1/admin/install/<iid>` `{status, reason}`                  | `unverified`, `verified`, `blocked`                                       |
| `POST /v1/admin/ip/<hash>` `{blocked, reason}`                     | bloque ou libère une adresse (hachée)                                     |
| `GET /v1/admin/stats`                                              | refus par jour et par motif, inscriptions de la dernière heure            |
| `POST /v1/admin/token` · `POST /v1/admin/client`                   | jeton embarqué, coupure ou révocation                                     |
| `GET /v1/health`                                                   | `{ ok, v }` sans authentification                                         |

## Rangement

`in/<iid>/<fb>/{_stamp,meta,f0…,_ok}` · `inst/<iid>.json` · `out/<iid>/<id>` · `ctl/clients.json` · `ctl/block.json` · compteurs dans la Garde (Durable Object SQLite).
