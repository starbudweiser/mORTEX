# Captures et démos à refaire pour la 3.0.0

Rien n'est produit : c'est la liste à valider. Toutes les images et vidéos actuelles montrent l'interface d'avant la 3.0.0 (voir `../inventaire.md`).

## Critères d'acceptation (à passer avant de montrer quoi que ce soit)

- Interface Flat Mat, orange du logo (accent par défaut), thème sombre sauf mention contraire, taille 100 %.
- Aucune donnée personnelle : pas de chemin `/Volumes/…`, pas de compte ni d'avatar Nexus, pas de nom de bouteille privé, pas de mod ou de téléchargement personnel. Données d'exemple neutres (noms de mods publics).
- Langue de l'appli forcée (`-AppleLanguages "(en)"`, puis `(fr)`) ; aucun texte coupé, aucune pastille tronquée, aucun état vide ou de chargement.
- Contraste lisible à l'agrandissement (texte secondaire inclus), « m » du nom en orange du logo.
- Lancement et prise en silence : `open -g -j`, jamais au premier plan ; la fenêtre se capture par son identifiant (`screencapture -l`) ou par l'outil `screenshot` de `mortex` (CLI).
- Chaque image est relue (zoom) avant envoi ; une capture contenant des données réelles est supprimée aussitôt.
- Formats : PNG 1600 px de large au plus (README, Nexus), WebP 1100 px (site wSHOWCASE, dossiers `en/` et `fr/`), bannière Nexus 1920×1080.

Données et jeu : le skill `live-test` du dépôt (AGENTS.md) prépare un dossier de jeu factice, donc sans installation réelle ni bibliothèque de Stéphan. Il faut une build 3.0.0 lancée, donc après `build_all` ; rien n'est capturable avant.

## Captures (9 indispensables, 6 en plus)

| N°  | Nom                   | Page et état à montrer                                                                                        | Où elle sert                              |
| --- | --------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 1   | `home`                | Accueil : à faire, avant de jouer, activité récente, bouteille, Time Machine, téléchargements                 | Nexus (principale), README, site, Discord |
| 2   | `mods`                | Mods avec le panneau de détail ouvert sur un mod                                                              | Nexus, README, site                       |
| 3   | `plugins-cleaner`     | Plugins triés par LOOT + feuille « Nettoyer… » (ITM et UDR comptés, mention de la sauvegarde)                 | Nexus, README                             |
| 4   | `resolve-conflicts`   | Assistant « Résoudre les conflits » avec 2 ou 3 problèmes et leurs choix, bouton « Appliquer (n) »            | Nexus, README, Discord                    |
| 5   | `time-machine`        | Time Machine : points, comparaison avec aujourd'hui                                                           | Nexus, README, site                       |
| 6   | `dxmt-workshop`       | Atelier DXMT : bilan de la bouteille                                                                          | Nexus, README                             |
| 7   | `settings-appearance` | Réglages › Apparence : accents, thème, tailles                                                                | Nexus, README                             |
| 8   | `connect-agent`       | « Connecter un agent IA… » avec 2 agents détectés                                                             | Nexus, README, Discord                    |
| 9   | `downloads`           | Téléchargements avec « Vider les terminés »                                                                   | Nexus                                     |
| 10  | `home-sand`           | Accueil en thème sable                                                                                        | README, Nexus (variante)                  |
| 11  | `palette-k`           | Palette ⌘K « Aller à… »                                                                                       | README, site                              |
| 12  | `collections`         | Collections : une installation en cours                                                                       | Nexus                                     |
| 13  | `profiles`            | Profils                                                                                                       | Nexus                                     |
| 14  | `savegames`           | Sauvegardes de parties avec le détail d'une sauvegarde                                                        | Nexus                                     |
| 15  | `cli`                 | Terminal : `mortex status`, `mortex problems`, `mortex clean … --check` (fond propre, aucun chemin personnel) | Nexus, README, Discord                    |

Chaque capture existe en anglais (obligatoire) et en français (README, site). Les légendes en 4 langues sont dans `../nexus/images.md` (n° 1 à 9).

À refaire en plus : bannière Nexus 1920×1080 (`nEXUSTOOLS/gen_mortex_banner.py`, lettrage H2 et orange du logo choisis le 20/12), et à vérifier : les écrans de lancement (`assets/images/splash*.png`, présents en en, es et it seulement, pas en fr).

## Démos vidéo

Chaîne : prise avec mTAPES (enregistre une fenêtre même masquée, annonce chaque action, exporte GIF « readme », MP4 1080p « release », MP4 vertical « short »), puis habillage mSOCLE (`node cli/msocle.mjs from-tape "<prise>.tape" --format 16x9 --famille standard`, puis `render`). mTAPES est en 1.2.1, mSOCLE a les briques titre, bandeau, sous-titres, chapitres, fenêtre macOS, zoom, fin. Le rendu HyperFrames est un calcul lourd : à lancer préfixé `calcul-lourd`, en arrière-plan.

| Démo                     | Durée     | Format               | Contenu                                                                                                                                                         | Usage                                                                                               |
| ------------------------ | --------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Démo principale          | 45 à 60 s | 16:9, MP4 1080p      | Accueil → ⌘K → Mods et panneau de détail → nettoyage d'un plugin → ⌘Z → Résoudre les conflits → point Time Machine → carte de fin (téléchargement, Discord)     | README (remplace la vidéo de 42 s, qui montre l'ancienne interface), Nexus, YouTube, GitHub release |
| GIF léger                | 10 à 15 s | 16:9, GIF « readme » | Nettoyage d'un plugin et annulation par ⌘Z                                                                                                                      | README, site                                                                                        |
| Short                    | 15 à 20 s | 9:16                 | « Un clic pour nettoyer, ⌘Z pour revenir » ; ou la ligne de commande pilotée par un agent                                                                       | Shorts, Reels, Discord                                                                              |
| Agent IA                 | 30 à 40 s | 16:9                 | Un agent installe une collection, répond au dialogue, nettoie, déploie, lit le journal (le « test sans clic » décrit dans `docs/agents.md`)                     | Nexus, YouTube, Discord                                                                             |
| Démo interactive du site | n/a       | web                  | Réplique interactive à refaire à l'identique de la nouvelle fenêtre (`js/demos/mORTEX.js` et `css/demos/mORTEX.css` de wSHOWCASE montrent l'ancienne interface) | wSHOWCASE                                                                                           |

Sous-titres et textes d'écran : en, fr, es, it, passés à Humanizer ; pas de voix off tant que Stéphan n'en veut pas (sinon `voix-locale`, calcul lourd en file). Musique : aucune par défaut.

Piste mineure : les 13 étapes de la visite guidée (`assets/tour`, audio en m4a) visent des repères `data-tour` que je ne trouve pas dans le code de la nouvelle interface. Hors périmètre ici, à vérifier dans la build avant de parler de la visite guidée.

## Ce que je propose

1. Valider cette liste, ou la réduire (par exemple : captures 1 à 9 en anglais + la démo principale + le short).
2. Une build 3.0.0 d'essai lancée (aucune capture n'est possible sans elle).
3. Ordre d'exécution : captures d'abord (silencieuses), relecture de Stéphan, puis prise vidéo, habillage et rendu en arrière-plan.

## État (20/12/2026, après l'accord de Stéphan)

- **Captures : faites**, 10 en anglais et 8 en français, dans `images/` (voir `images/INDEX.md`). Prises sur une instance de test silencieuse, profil vierge, faux jeu et mods d'exemple ; relues une à une.
- **Pas faits :** Téléchargements, Collections, Profils, Sauvegardes (voir `images/INDEX.md`), l'image du terminal (la sortie réelle de la CLI est dans `cli-output-en.txt`, à mettre en forme si besoin).
- **Démos vidéo : non produites.** Deux raisons. Le serveur MCP de mTAPES est éteint par défaut et ne s'allume que dans une nouvelle session (règle de Stéphan), donc pas de prise `.tape` à habiller avec mSOCLE depuis ici. Et un essai de prise brute (enregistrement de la fenêtre de test) a révélé un défaut de l'appli : après « Nettoyer… », avec le déploiement par clones APFS, Vortex ouvre son dialogue « External Changes » au déploiement suivant, ce qui gâcherait la démo « nettoyer puis ⌘Z ». À régler (ou à contourner en déploiement par liens physiques, non essayé) avant de filmer.
- **Suite proposée :** une session dédiée, avec `mtapes` allumé, qui rejoue le scénario de « Démo principale » sur le profil de test (`scratchpad/mortex-comm`, à recréer si le scratchpad est vidé : script `make.mjs` + profil vierge) puis habille avec mSOCLE, rendu en `calcul-lourd`.
