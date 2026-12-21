# Démos vidéo mORTEX 3.1.1 : brouillons produits (21/12/2026)

Rien n'est publié, envoyé ni commité. Vidéos muettes, sans musique. Les fichiers `mortex-3.0.0-*` (anciens) sont encore là : un hook interdit `rm`, donc les nouveaux fichiers portent le préfixe `mortex-3.1.1-*` et rien n'a été écrasé (voir « À faire par Stéphan »).

## Livrables (4 langues : en, fr, es, it)

| Fichier                              | Durée         | Format                 | Contenu                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------ | ------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mortex-3.1.1-demo-<lang>-16x9.mp4`  | 51,2 à 51,5 s | 1920×1080, 30 i/s      | Titre, Accueil (« Avant de jouer »), ⌘K, Mods et panneau de détail, nettoyage d'un plugin de mod par le menu « … » (feuille de confirmation), ⌘Z, Résoudre les conflits (pastille « Maître manquant »), Connecter un agent IA (accord avant chaque changement), Time Machine (comparaison), carte de fin (GitHub et Discord) |
| `mortex-3.1.1-clean-undo-<lang>.gif` | 13,2 s        | 960×540, 12 i/s, ~5 Mo | Nettoyage et retour par ⌘Z                                                                                                                                                                                                                                                                                                   |
| `mortex-3.1.1-short-<lang>-9x16.mp4` | 19,8 s        | 1080×1920              | « Un clic pour nettoyer, ⌘Z pour revenir »                                                                                                                                                                                                                                                                                   |
| `chapitres-youtube-<lang>.txt`       |               |                        | Chapitres à coller dans la description YouTube                                                                                                                                                                                                                                                                               |

Durée : 51,2 s (en), 51,4 s (fr, it), 51,5 s (es), pour une cible de 50 à 52 s. Comparatif Time Machine : 4,2 s de lecture (2 s avant). Temps morts coupés : 4,8 s cumulés, uniquement dans des plans fixes.

## Ce qui a changé par rapport à la 3.0.0

- **Le vrai parcours de nettoyage est filmé.** « External Changes » est corrigé : le plugin `RebalancedSpells.esp` est maintenant un plugin d'un mod installé (« Rebalanced Spells »), plus un fichier posé dans `Data`. Nettoyé : fichier réécrit sur place (lien physique conservé, 1460 → 643 octets), aucun dialogue, déploiement « à jour ». ⌘Z restaure le fichier d'origine (1460 octets) et la feuille propose de nouveau « 18 enregistrements ». Vérifié sur disque avant la prise.
- Feuilles qui montent du bas : « Nettoyer RebalancedSpells.esp ? » (via menu « … » > dernier élément), « Résoudre les conflits » (clic sur la pastille « Maître manquant » de la ligne SkylineAddon.esp), « Connecter un agent IA » (événement `mortex-open-agents`).
- Repères du scénario : plus de sélection de ligne avant « Résoudre » ; boutons des feuilles trouvés par position (dernier bouton = action) donc indépendants de la langue ; ⌘K : requête « mods » en anglais, « mod » ailleurs, avec contrôle que l'option sélectionnée est bien « Mods » (sinon la prise échoue au lieu de filmer une autre page).
- Sous-titres : en bas, sauf pendant la feuille « Résoudre les conflits » (en haut, pour ne pas cacher ses boutons).

## Défauts de l'appli relevés (rien n'a été modifié)

1. **fr, feuille « Résoudre les conflits »** : « Une problème sur une plugin. » (accords). es : « Una problema en un plugin », it : « Una problema su un plugin » : même gabarit, mal accordé (l'it a le même défaut).
2. **fr, détail d'un mod** : section « Plantages » = traduction correcte de « Crashes » (relue le 21/12), pas un défaut.
3. **Mods, colonne Version** : encore trop étroite pour « 2.0.0 » et « 4.0.0 » (tronqués en « 4… »). Contourné avec des versions « 2.0 » et « 4.0 ». « il y a quelques secondes » n'est plus tronqué en fr/es/it (défaut 3.0 corrigé).
4. **Mods** : une icône d'avertissement « Mod source unknown » suit chaque version (mods locaux).
5. **Accueil** : le bouton « Ouvrir l'atelier DXMT » et la ligne « DXMT actif » sont visibles à l'écran (l'Atelier n'est jamais ouvert dans les prises). L'activité récente est bien traduite en fr/es/it (défaut 3.0 corrigé).
6. **⌘K** : en anglais, « mod » (sans s) peut désigner la page Collections de Nexus selon la position du pointeur (survol d'un résultat), et la page Nexus affiche alors du contenu public en ligne. La prise a été refaite avec la requête « mods » et le pointeur hors de la liste.
7. **Time Machine** : les deux points affichent la même heure (création quasi simultanée dans le profil de test) ; noms courts conservés (« Rock Textures », « Torchlight HD ») pour éviter la troncature à 13 caractères.
8. Aucune confirmation visible après « Nettoyer » (pas de toast relevé pendant les prises) ; la preuve du retour est la feuille rouverte après ⌘Z. Non revérifié en 3.1.1 hors prise.

## Contrôles faits

- Planches image par image (toutes les 2 s) des 4 versions principales, planche des 4 shorts, planche du GIF it, zooms plein cadre sur la page Mods (fr, it), le short (fr, es), les feuilles. Aucun texte coupé en fr, es, it dans les cadrages filmés ; aucun chemin ni compte visible (barre « Non connecté », faux jeu Skyrim SE dans une fausse bouteille CrossOver, mods inventés).
- Instance pilotée contrôlée à chaque prise : `summary().userData` = profil de test, utilisateur Nexus `null` ; port 9444 uniquement ; lancement `open -g -j -n`, jamais de focus pris.
- MetalFX non cité. Atelier DXMT non filmé.
- Textes d'écran (4 langues) relus selon les règles Humanizer (phrases courtes, sans tiret cadratin) ; à valider par Stéphan. Nouveaux textes : « Connectez votre agent IA. Il demande avant chaque changement. » et équivalents.

## Pas vérifié

- Relecture image par image faite sur planches (1 image / 2 s) et zooms ciblés, pas sur chaque image.
- Textes à valider par Stéphan, ainsi que la durée (51 s).

## À faire par Stéphan

- Les anciennes vidéos `mortex-3.0.0-*` et les prises de test `~/Movies/mTAPES/mortex-demo-*` (dont des prises interrompues « c1 », « c2 » et « d\* ») sont à supprimer à la main si besoin.
- Le serveur MCP de mTAPES : `mcpEnabled` remis à 0.

## Chaîne et rejouer

Scripts dans `dev/tools/captures-demos/` (chemins du scratchpad de la session en dur : `/private/tmp/claude-501/s/595786552149/scratchpad/demo`, à adapter). `V=<suffixe> pipeline.sh <langue> <prise> [reuse]` rejoue tout : bouteille neuve, profil neuf, 14 mods d'exemple, prise filmée par mTAPES, export `plain`, habillage mSOCLE (`--version 3.1.1`), rendus `calcul-lourd`, GIF. `shorts.sh` refait les 4 shorts. Pièges inchangés (pointeur réel retiré par `cleanptr.py` et `cleanevents.py`, pastille de partage d'écran masquée par `delogo`, langue forcée dans l'appli, pas de brique `chapitres`). Prises retenues : en `c3`, fr `efr2`, es `ees`, it `eit` (port 9444).

## Sous-titre du plan « Connecter un agent IA » (21/12, après relecture)

Texte raccourci (« Your agent asks first. », « Votre agent demande d’abord. », « Tu agente pregunta primero. », « Il tuo agente chiede prima. ») et décalé dans le temps : il apparaît juste après la fermeture du panneau (entre 43,7 s et 44,1 s selon la langue, jusqu’à 45 s), sur la page Plugins, pour ne plus recouvrir le panneau. Placé en haut il cachait le titre du panneau, donc écarté. Durée de lecture : environ 1 s à 1,3 s.

## GIF du README

Le README (brouillon `readme/README.3.0.0.md`) affiche `assets/demo/mortex-3.1.1-clean-undo-<lang>.gif` dans chaque langue. Les fichiers sont à copier de `captures-demos/videos/` vers `assets/demo/` du dépôt une fois les GIF définitifs (la session vidéo peut encore les régénérer), puis à commiter avec l'accord de Stéphan. Environ 5 Mo par langue.

## Corrections du 21/12 (réserves levées, brouillons toujours)

1. **Short** : zooms recadrés (phase 2 : x 0,72, échelle 1,9 ; phase 3 : x 0,55, y 0,58, échelle 2,0). Le menu « … » et la feuille de confirmation sont entiers dans les 4 langues (vérifié sur images).
2. **Comparatif Time Machine** : 4,2 s de lecture dans les 4 langues (image finale prolongée de 1,1 à 1,3 s, zoom final allongé).
3. **Durée** : coupes de plans fixes sans changement à l'écran (accueil 0,4 s, détail Mods 0,4 s, après ⌘Z 1,1 s, avant et après la feuille de conflits 0,9 s et 1,0 s, panneau agent 1,3 s ; le panneau reste 3,2 s à l'écran). Résultat : 51,2 à 51,5 s.
4. **Sous-titre du plan agent** : 2,35 s à l'écran (2,25 s en fr), en bas, après la fermeture du panneau (fermé à 38,5 s en en, 38,8 s en fr, 38,9 s en es, 38,75 s en it ; sous-titre de 38,6 s à 40,9 s en en). Une image fixe de 0,5 s a été ajoutée pour cela.
5. **Chapitres** : mis à jour (0:24 ⌘Z, 0:30 conflits, 0:35 agent, 0:40 ou 0:41 Time Machine).
6. **Contrôles** : `ffprobe` des 12 vidéos : H.264, sans piste audio, 1920×1080 (principales), 1080×1920 (shorts). Planches image par image des 4 principales (fin), du short (4 langues, phases 2 et 3), du GIF en.
7. **Méthode** : les prises mTAPES de test n'existent plus dans `~/Movies/mTAPES`. Les montages repartent des captures exportées (`out/main-<lang>-capture.mp4`) via `retime.py` (coupes, image prolongée, nouveaux temps), `compose.py` (plan lu dans `out/plan-<lang>.json`), `rerender2.sh` et `shorts2.sh`. Aucune nouvelle prise : l'appli n'a pas été relancée.
8. **Reste** : textes à valider par Stéphan ; le zoom final sur le comparatif rogne la gauche de la liste (voulu, la colonne de détail reste entière) ; défauts de l'appli ci-dessus inchangés (build 3.1.1 installée).

9. **Titre (21/12)** : version « 3.1.1 » retirée du titre (principales et shorts) ; titre des shorts recentré (la brique mSOCLE le décalait vers le haut en 9:16) par une feuille de style du projet, brique mSOCLE intacte. 8 vidéos re-rendues.
