# Chantier Rust (macOS)

Ce document dit ce que mORTEX peut gagner à passer des briques en Rust, ce qui ne vaut pas la peine, et comment on le fait sans rien casser. Il s'adresse à qui touche au code natif ou aux performances de mORTEX.

Décision de Stéphan : portage partiel, jamais total. L'appli reste Electron et TypeScript. On remplace une brique seulement si une mesure montre un gain, et l'ancien code JavaScript reste en secours.

## Ce que les mesures disent

Machine : Mac à 18 cœurs. Dossiers réels : installations Wabbajack de 33 000 à 300 000 fichiers, sur un disque USB à plateaux (LaCie) pour le parcours, sur le SSD interne pour les liens. Le prototype Rust n'utilise que la bibliothèque standard, avec des threads. Il ne fabrique pas encore les objets rendus à Node (chemin, date), donc son gain réel sera un peu plus faible.

| Brique                                              | JavaScript actuel        | Rust (prototype)         | Gain                                            |
| --------------------------------------------------- | ------------------------ | ------------------------ | ----------------------------------------------- |
| Parcours de dossier, cache chaud (209 499 fichiers) | 2,18 s                   | 0,22 à 0,27 s            | 8 à 10 fois                                     |
| Parcours de dossier, cache froid, disque à plateaux | 4 000 à 6 000 fichiers/s | 4 800 à 8 700 fichiers/s | 1 à 1,5 fois                                    |
| Création de 20 000 liens physiques (SSD)            | 1,71 s                   | 1,99 s                   | aucun                                           |
| SHA-256 d'un fichier de 1 Gio                       | 1,99 Go/s                | non mesuré               | aucun attendu (Node utilise déjà le code natif) |

Lecture :

- Dans ce premier jeu de mesures, seul le parcours profite de Rust, et seulement quand les métadonnées sont en mémoire (relances, SSD). À froid sur un disque à plateaux, c'est le disque qui limite. Le profil de l'appli réelle, plus bas, fait apparaître un gain bien plus grand ailleurs.
- Les liens physiques sont limités par le système de fichiers, pas par JavaScript.
- Le hachage utilise déjà le code natif de Node. Le lecteur BA2 passe par `zlib` de Node, donc natif aussi. Reste le BSA Skyrim SE, lu avec `lz4js` (JavaScript pur) : petit candidat, non mesuré.
- Déjà natif : LOOT (`mac/native/libloot`, en Rust), FOMOD (C# compilé NativeAOT), extraction d'archives (`7zz`), correctifs binaires (`src/main/src/bsdiff`, hdiffpatch en WASM).

## Profil de l'appli réelle

Source : `vortex.log` de mORTEX 2.1.1 sur le profil Skyrim SE de Stéphan (bouteille sur SSD externe), plus des essais de clonage sur une arborescence de 20 000 fichiers du SSD interne. Lecture seule : rien n'a été déployé ni modifié pour mesurer.

| Opération                                                                 | Durée relevée                                           | Où le temps passe                                                                                     |
| ------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Déploiement (14 912 fichiers)                                             | 28 s au total                                           | 25,7 s dans l'instantané Time Machine, environ 2 s pour créer les liens                               |
| Instantané « deploy » (6 relevés)                                         | 3,6 à 29 s, de plus en plus long avec le nombre de mods | `cp -cRp` du dossier Data et du dossier de préparation (`src/renderer/src/util/macos/timeMachine.ts`) |
| « Découverte des outils relatifs » à chaque ouverture du jeu (47 relevés) | 0,3 s au mieux, 3,7 s en médiane, 21,5 s au pire        | parcours complet du dossier du jeu (`gamemode_management/util/discovery.ts`)                          |
| Tri des plugins (8 relevés)                                               | 0,2 s au mieux, 0,7 s en médiane, 13 s au pire          | LOOT, déjà en Rust ; le reste est du chargement, non analysé                                          |
| Installation d'un mod de 27 instructions                                  | 0,8 s                                                   | rien à gagner                                                                                         |
| Compilation des feuilles de style au démarrage                            | 2 fois 0,22 s                                           | négligeable                                                                                           |

L'appli au repos ne consomme rien (0 % de processeur, 160 Mo pour le processus principal). Le journal signale 93 fois une mémoire du renderer qui grandit vite (jusqu'à 1,55 Go sur 4 Go autorisés) : à surveiller, mais ce n'est pas un sujet Rust.

Ce que ça change : le vrai coût d'un déploiement n'est ni le parcours ni les liens, c'est l'instantané. `cp -c` clone fichier par fichier ; l'appel système `clonefile(2)` sur le dossier entier clone tout l'arbre en une fois.

| Clonage de 20 000 fichiers (200 dossiers, liens physiques) | Durée                         |
| ---------------------------------------------------------- | ----------------------------- |
| `cp -cRp` sur le contenu (code actuel)                     | 2,10 à 2,39 s                 |
| `cp -cRp` sur le dossier lui-même                          | 2,12 s                        |
| `clonefile(2)` sur le dossier entier                       | 0,18 s (13 fois plus rapide)  |
| `clonefile(2)` fichier par fichier, 8 threads              | 0,71 s (3,4 fois plus rapide) |

`cp` ne profite donc pas de l'appel sur le dossier : il faut un appel natif direct, ce qui justifie Rust ici. Le contenu cloné est identique (`diff -r` sans écart).

Ordre retenu : lot 1 = clonage d'instantané, lot 2 = parcours de dossier.

## Lot 1 : clonage des instantanés Time Machine

Objectif : passer l'instantané de 25 s à environ 2 s sur le profil actuel (extrapolé des essais ci-dessus, à confirmer sur les vrais dossiers). C'est le gain le plus visible de tout le chantier : chaque déploiement attend cet instantané.

Forme : un petit exécutable Rust, `mortex-clone [--skip-suffix .installing] <source> <destination>`, livré dans `Contents/Resources/mortex-clone` et appelé par `execFile`, comme `/bin/cp` aujourd'hui. Il n'a aucune dépendance (rien à télécharger) et pas d'addon Node à recompiler à chaque version d'Electron. Le code est dans `mac/rust/mortex-clone/` : `mac/native/` est ignoré par git, il ne reçoit que les sorties de compilation.

Principe « rien ne casse » :

- Repli sur `cp -cRp` si l'exécutable manque, échoue, ou si la destination n'est pas sur le même volume APFS (`canClone` le vérifie déjà).
- `MORTEX_NO_NATIVE_CLONE=1` force l'ancienne méthode. Pas de case dans l'interface pour l'instant : l'interface est en refonte dans une autre session.
- La destination ne doit pas exister avant l'appel : `createSnapshot` clone dans `<id>.partial/Data` et `staging`, il faut créer le dossier parent seulement.
- Le dossier de préparation exclut les dossiers `*.installing` (mods en cours d'installation) : on clone tout, puis on retire ces entrées dans le clone.
- Un fichier qui disparaît pendant le clonage ne doit pas faire échouer l'instantané (comportement actuel de `cloneContents` avec `skip`).

Tests de parité : même arborescence clonée par les deux méthodes, puis comparaison du contenu, des droits, des dates, des attributs étendus, des liens symboliques (relatifs et cassés), des fichiers à liens physiques (les clones doivent être indépendants), des noms accentués, des dossiers vides et d'un fichier de plusieurs Go ; puis restauration d'un instantané fait avec chaque méthode.

Critère d'acceptation : instantané au moins 5 fois plus rapide sur le profil réel, restauration identique, et aucun écart sur les tests de parité.

État : écrit, testé et livré dans la build. Les tests de `timeMachine.test.ts` tournent avec chaque méthode (`cp` seul, puis `mortex-clone`) et comparent contenu, droits, dates, liens, attributs étendus et indépendance des copies ; deux tests couvrent le repli (exécutable cassé, exécutable absent). Mesuré dans l'appli le 20/12 (mORTEX 2.1.1 avec le lot 1, même profil, déploiement manuel sans changement) : instantané 2,6 s contre 25,7 s (environ 10 fois plus rapide), déploiement complet environ 7 s contre 28 s. Le journal indique `clone: "native"`. Contrôle du contenu : l'instantané compte 229 369 fichiers dans Data et 22 832 dans le dossier de préparation, soit exactement le nombre de fichiers des dossiers vivants au même moment.

## Lot 2 : parcours de dossier

Sous macOS, le paquet `turbowalk` n'a pas de version native. Il retombe sur `walk.js` : `readdir` puis `lstat` de chaque entrée, 50 à la fois, sous-dossiers l'un après l'autre. mORTEX a aussi son propre parcours pour les numéros de lien et d'inode (`src/renderer/src/util/macos/turbowalkLinks.ts`). Le lot 2 les remplace par un seul module Rust. Mesure dans l'appli : la découverte des outils relatifs parcourt tout le dossier du jeu à chaque ouverture (3,7 s en médiane), c'est son premier bénéficiaire.

### Principe « rien ne casse »

1. Le module est une crate `napi-rs` dans `mac/rust/mortex-native/` (à côté de `mortex-clone`, hors de `mac/native/` qui n'est pas versionné). Elle expose une seule fonction de parcours au départ.
2. On ne touche pas aux consommateurs. Plus de 25 fichiers importent `turbowalk` ; on remplace la branche non Windows du paquet par un patch pnpm (`patches/`, comme pour `drivelist`) qui appelle l'addon si présent.
3. Repli automatique : si l'addon manque, ne se charge pas ou échoue, le patch exécute l'ancien code JavaScript, inchangé. Un réglage permet de forcer l'ancien parcours.
4. Même contrat que l'actuel : lots d'entrées `{ filePath, isDirectory, size, length, mtime }` (avec `linkCount` et `idStr` pour `details: true`), dossier absent donné comme liste vide, options `recurse`, `skipHidden`, `skipLinks`, `skipInaccessible`, `terminators` et `threshold`.
5. Annulation et erreurs : une annulation arrête le parcours sans fuite de threads ; une erreur d'un sous-dossier ne tue pas le parcours (`skipInaccessible`).

### Points à vérifier avant d'écrire le code

- `mtime` : la déclaration TypeScript annonce des secondes, le repli JavaScript renvoie un objet `Date`. Relever ce que chaque consommateur lit, et garder le comportement réel.
- Ordre des entrées : le repli parcourt dans l'ordre du disque, un dossier après l'autre. Un parcours parallèle ne garantit aucun ordre. Chercher les consommateurs qui en dépendent (`LinkingDeployment`, `conflicts`, `refreshSavegames`) ; au besoin, émettre dossier par dossier dans un ordre stable.
- Noms accentués : APFS et les archives mélangent NFC et NFD. Le chemin rendu doit être identique octet pour octet à celui de `fs.readdir`.
- Liens symboliques : ne pas les suivre, les lister, et ne pas planter sur un lien cassé.
- Coût du pont Node : fabriquer 200 000 objets coûte. À mesurer dans l'addon réel ; si besoin, rendre des lots plus gros ou des tableaux de colonnes.

### Tests de parité

Un test lance l'ancien parcours et le nouveau sur les mêmes arborescences et exige des listes identiques (triées) :

- arborescence réelle moyenne (une installation Wabbajack) ;
- noms accentués en NFC et en NFD, espaces, caractères rares ;
- lien symbolique valide, lien cassé, boucle ;
- dossier absent, dossier sans droit de lecture, fichier au lieu d'un dossier ;
- dossier vide, dossier de 100 000 fichiers à plat, imbrication profonde ;
- annulation en cours de route.

Les tests vivent à côté du patch et tournent avec `pnpm exec vitest run` depuis le projet concerné, jamais `verify` pendant une session de développement active (voir `AGENTS.md`).

### Mesures avant et après

Le critère d'acceptation du lot 2 : sur les mêmes dossiers, cache chaud, gain d'au moins 5 fois mesuré avec l'addon réel (objets rendus à Node compris), et aucune régression à froid. Sinon on ne livre pas. L'extension de développement `src/renderer/src/extensions/vortex_benchmarks` sert à relancer ces mesures.

### Build et livraison

- Script `mac/mortex_native.sh` sur le modèle de `mac/loot_native.sh` : compile en `aarch64-apple-darwin`, dépose le `.node` dans `mac/native/out/`, journal dans `logs/`.
- `build_all.sh mORTEX` l'appelle avant l'empaquetage ; la signature passe par `sign_app.sh` comme le reste (jamais de signature séparée).
- La première compilation télécharge les crates `napi`, `napi-derive` et `napi-build` (déjà utilisées par `libloot/nodejs`). `rayon` et `walkdir` sont déjà dans le cache local.
- Rien n'est notarisé ni poussé sans l'accord explicite de Stéphan.

### État du lot 2

Écrit et testé. Pas encore dans une build : rien n'a été compilé dans l'appli installée, que la session de refonte de l'interface utilise.

Ce qui existe :

- `mac/rust/mortex-native/` : addon `napi-rs`, lecture par `opendir`/`readdir`/`fstatat` (une allocation par dossier, pas par fichier : avec `std::fs`, les threads plafonnaient à 4 sous Electron), parcours des sous-dossiers en parallèle sur 8 threads au plus, résultat rendu en colonnes (tableaux typés) que le JavaScript assemble en objets.
- `mac/mortex_native.sh` compile et dépose `mac/native/out/mortex-native.node` ; `package.sh` le copie dans `Resources` (un échec de compilation arrête le paquet, comme `mortex-clone`) ; `rebuild.sh` l'appelle aussi.
- `patches/turbowalk@3.2.0.patch` ajoute `walk_native.js` au paquet et y redirige la branche non Windows de `index.js`. `turbowalkLinks.ts` passe par la même fonction en mode détails (`linkCount`, `idStr`, `isReparsePoint`).
- Repli : addon absent, impossible à charger ou en panne avant le premier lot, on exécute l'ancien code. `MORTEX_NO_NATIVE_WALK=1` force l'ancien parcours, `MORTEX_NATIVE_ADDON` désigne un autre `.node`, `MORTEX_WALK_THREADS` règle le nombre de threads. Un panic Rust est rattrapé et déclenche le repli, il n'abat pas l'appli.

Parité : `turbowalkNative.test.ts` compare l'ancien et le nouveau parcours, lot par lot, valeur par valeur (ordre, un lot par dossier dont les vides, `mtime` en `Date`, erreurs `ENOENT`, `ENOTDIR`, `EACCES` avec les lots déjà rendus). Il couvre les noms NFC et NFD, les liens symboliques valides, cassés et en boucle, un dossier de 4 000 fichiers, 40 niveaux d'imbrication, la barre finale et les chemins relatifs, et le mode détails face à `walkLinksFallback`. 18 tests, plus les 157 de `src/util/macos`. Le résultat est aussi identique sur le dossier Data de Skyrim (246 479 entrées, 17 111 lots) et sur le dossier de préparation (25 598 entrées).

Constat à décider : `walk.js` ne lit aucune option. `recurse: false`, `skipHidden`, `skipLinks` et `terminators` sont sans effet sous macOS (le parcours descend toujours, liste les fichiers cachés et n'émet pas de terminateurs), alors que des consommateurs les passent (`LinkingDeployment`, `refreshSavegames`, `discovery`). Le natif reproduit ce comportement pour ne rien changer. Faire respecter ces options change les résultats de plusieurs consommateurs : à traiter à part, avec ses propres tests.

Mesures, cache chaud, objets assemblés côté JavaScript compris :

| Dossier                                                                                   | Ancien      | Natif         | Gain           |
| ----------------------------------------------------------------------------------------- | ----------- | ------------- | -------------- |
| Data de Skyrim, 246 479 entrées (SSD externe APFS), sous Electron                         | 1,9 à 2,1 s | 0,34 à 0,36 s | 5,4 à 6 fois   |
| Idem, sous Node                                                                           | 2,0 à 2,2 s | 0,33 à 0,38 s | 5,7 à 6,4 fois |
| Dossier de préparation, 25 598 entrées                                                    | 0,26 s      | 0,04 s        | 5,7 à 6 fois   |
| Installation Wabbajack, 240 631 entrées (disque USB à plateaux, APFS), parcours Rust seul |             | 0,28 à 0,31 s |                |

À froid, sur le disque à plateaux : 5 145 entrées par seconde pour le natif contre 4 452 pour l'ancien (dossiers différents, de taille voisine). Pas de régression, et pas de gain non plus : le disque limite. Nombre de threads, parcours Rust seul : 1 thread 0,8 s, 2 threads 0,5 s, 4 threads 0,33 s, 8 threads 0,28 s, au-delà rien de plus.

Contrôle sur la build installée (20/12, Electron 45 de l'appli, fichiers de `app.asar` et `Resources/mortex-native.node`) : l'addon se charge, le nombre d'entrées est le même. Sur le dossier Data (246 479 entrées), l'ancien parcours prend 1,7 à 2,5 s et le natif 0,34 à 0,55 s, soit 4,3 à 4,8 fois, mesuré alors que la machine était chargée (charge moyenne 9, une compilation de l'autre session venait de finir) ; sur le dossier de préparation, 11 fois. À machine calme, la même mesure donnait 5,4 à 6 fois : le seuil de 5 fois dépend de la charge, le noyau limite le natif.

Mesure dans l'appli (20/12) : la découverte des outils relatifs, journalisée à chaque ouverture du jeu, passe de 5,3 à 5,5 s (builds sans l'addon, même dossier Skyrim, trois relevés du jour) à 1,3 à 1,6 s (builds avec l'addon, six relevés), soit environ 3,5 à 4 fois plus rapide. Le gain est inférieur à celui du parcours seul parce que l'opération compare aussi chaque fichier à la liste des outils connus.

Reste à faire avant de livrer : l'accord de Stéphan pour notariser et pousser.

## Lots suivants (à décider sur mesure)

| Lot | Brique                                                            | Raison de l'envisager                                                           | État                                                                   |
| --- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 3   | Lecture BSA v105 (LZ4)                                            | `lz4js` est en JavaScript pur ; une crate LZ4 serait plusieurs fois plus rapide | mesuré le 20/12 : écarté (voir ci-dessous)                             |
| 4   | Copie récursive et clonage APFS (`copyRecursive.ts`, `dedupe.ts`) | réutilise `mortex-clone` du lot 1 ; hachage groupé                              | mesuré le 20/12 : Rust écarté, pistes en JavaScript (voir ci-dessous)  |
| 5   | Parcours de `gameFolderCheck`                                     | réutilise le module du lot 2                                                    | déjà couvert : `listing.ts` appelle `turbowalk`, donc l'addon du lot 2 |

Pistes écartées par les mesures : hachage SHA-256, création de liens physiques, décompression LZ4 des BSA, copie et dédoublonnage. On les rouvre seulement si un profil de l'appli réelle montre autre chose.

### Lot 3 : décompression LZ4 des BSA, écartée

Mesure sur `Skyrim - Meshes0.bsa` (BSA v105, 1,15 Go compressés, 2,1 Go décompressés, 19 443 fichiers, SSD externe) : `lz4js` décompresse tout en 4,5 s, soit 463 Mo/s ; la lecture du disque prend 0,4 s. Une crate LZ4 en Rust irait plusieurs fois plus vite, mais l'appli ne décompresse jamais une archive entière :

- `extractAll` n'est appelé que par la fusion d'archives (`modMerging.ts`), qui ne s'active que si un jeu définit `mergeArchive`. Seule l'extension de Dragon's Dogma le fait, pour ses archives `.arc` et non des BSA.
- Les autres lectures de BSA extraient un seul petit fichier (`ini_editor/controls.ts` lit `Skyrim - Interface.bsa`, qui n'est même pas compressée), listent les noms (`archiveCheck.ts`) ou écrivent une archive minuscule (`bsaRedirection.ts`).

Un gain de 4 s sur une opération que personne ne déclenche ne justifie ni une dépendance ni un risque. À rouvrir si une fonction d'extraction complète de BSA apparaît.

### Lot 4 : copie et dédoublonnage, Rust écarté

Mesuré le 20/12 sur le vrai dossier de préparation (11 Go, 25 598 entrées, SSD externe dont le débit de lecture plafonne à 958 Mo/s).

**Dédoublonnage** (`findDuplicates`, bouton de la page santé de la bouteille) : 22,9 s au total, dont 22,5 s de hachage et 0,4 s de parcours. Il hache 6 932 fichiers, soit 9,0 Go, à 401 Mo/s : 42 % du débit du disque, parce que les fichiers sont lus l'un après l'autre par blocs de 64 Ko. Aucun doublon nouveau n'est trouvé, les 3 239 fichiers déjà clonés sont pourtant hachés à chaque passage. Même un module Rust ne pourrait pas passer sous 9,4 s (le disque limite), contre 22,5 s aujourd'hui : un gain de 2,4 fois au mieux, que le JavaScript atteint aussi avec des blocs de 1 Mo et quelques fichiers en parallèle. Mieux encore : noter l'empreinte dans le registre `.mortex-clones.json` pour ne plus rehacher les fichiers déjà clonés, et écarter les fichiers de même taille par une empreinte de leurs 64 premiers Ko avant de les hacher en entier.

**Clonage** (`cloneDuplicates`) : un `cp -cp` lancé par fichier coûte 0,87 ms, un appel direct à `clonefile(2)` 0,07 ms (12 fois moins). Pour 3 239 fichiers, 2,8 s contre 0,2 s : 2,6 s de gagnés, que `mortex-native` pourrait fournir, mais sur une action que l'utilisateur lance à la main et qui n'est pas dominée par ce poste.

**Copie récursive** (`copyRecursive.ts`, seulement l'import depuis Mod Organizer 2) : 218 Mo en 159 ms en JavaScript, 42 ms avec `cp -R`, 7 ms avec `cp -cR` (clone APFS, même volume). Un seul `cp -cR` suffirait à la place du parcours en JavaScript quand source et destination sont sur le même volume ; aucun besoin de Rust, et l'opération est rare.

Les trois pistes se règlent sans Rust, sauf le clonage fichier par fichier, dont le gain absolu est faible.

**Fait en JavaScript le 20/12** (`dedupe.ts`, 6 tests dont la comparaison à un hachage complet naïf) : lecture par blocs de 1 Mo, 4 fichiers lus à la fois, départage des fichiers de même taille par leurs 64 premiers Ko, et empreintes (complète et des 64 premiers Ko) gardées dans `.mortex-clones.json` pour les fichiers clonés, valables tant que taille et date n'ont pas changé. Sur le même dossier de préparation, machine chargée : 22,9 s avant (9,8 s avec le cache chaud) ; 4,0 s à la première analyse après la mise à jour, qui complète le registre ; 0,9 à 1,1 s ensuite, dont 0,4 s de parcours. Les anciens registres restent lisibles et se complètent seuls.

## Fichiers à connaître

- `mac/native/libloot/nodejs/Cargo.toml` : exemple de crate `napi-rs` déjà dans le dépôt.
- `mac/loot_native.sh`, `mac/fomod_native.sh` : modèles des scripts de build natif.
- `src/renderer/src/util/macos/timeMachine.ts` : création et restauration des instantanés (lot 1).
- `src/renderer/src/util/macos/turbowalkLinks.ts` : parcours actuel avec numéros de lien et d'inode.
- `src/renderer/src/extensions/mod_management/LinkingDeployment.ts` : principal consommateur du parcours (déploiement).
- `patches/` : patches pnpm (voir `drivelist@10.0.2.patch`).
- `src/renderer/src/extensions/vortex_benchmarks/` : page de mesures (développement seulement).
