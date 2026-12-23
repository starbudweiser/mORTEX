# Captures 3.0.0 (produites le 20/12/2026)

Build 3.0.0 installée (`~/Applications/Skyrim Tools/mORTEX.app`), lancée en silence (`open -g -j -n`) avec un profil vierge (`--user-data`), un faux jeu Skyrim SE dans une fausse bouteille CrossOver et 15 mods d'exemple installés par l'appli elle-même (archives zip de plugins synthétiques, noms inventés). Aucune donnée de Stéphan : pas de compte, de bibliothèque, de chemin ni de bouteille réelle. Chaque image est en PNG de 1600 px de large (prise à 2880 px), thème sombre, taille 100 %, orange du logo ; `en/` en anglais, `fr/` en français.

| Fichier               | Ce qu'il montre                                                                                  | En  | Fr  | Légende (EN)                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------ | --- | --- | ------------------------------------------------------------------------------------------------------ |
| `home`                | Accueil : à faire, avant de jouer, activité, bouteille, Time Machine                             | oui | oui | The Home page: what is left to do, checks before you play, the state of your CrossOver bottle.         |
| `mods`                | Mods avec le panneau de détail                                                                   | oui | oui | Mods, with the detail panel on the right.                                                              |
| `plugins-cleaner`     | Fenêtre « Nettoyer… » : 18 enregistrements identiques, 2 références supprimées, 1 navmesh laissé | oui | oui | Plugins sorted by LOOT, and the built-in cleaner with its backup.                                      |
| `resolve-conflicts`   | Assistant : maître installé mais désactivé, deux choix                                           | oui | oui | The "Resolve conflicts" assistant: every problem with its choices, and nothing changes before "Apply". |
| `time-machine`        | Deux points et la comparaison avec aujourd'hui                                                   | oui | oui | Time Machine (Mac exclusive): a restore point before each deployment, and a comparison with today.     |
| `dxmt-workshop`       | Haut de la page (bilan de la bouteille), recadré                                                 | oui | non | DXMT workshop (Mac exclusive): your bottle checked at a glance.                                        |
| `settings-appearance` | Réglages › Apparence : accents, thème, tailles                                                   | oui | oui | Settings: accent colour, theme (dark or sand), interface size and text size.                           |
| `connect-agent`       | « Connecter un agent IA… »                                                                       | oui | oui | "Connect an AI agent…": one button per agent found on your Mac.                                        |
| `home-sand`           | Accueil en thème clair (sable)                                                                   | oui | non | The Home page in the sand theme.                                                                       |
| `palette-k`           | Palette ⌘K « Aller à… »                                                                          | oui | oui | ⌘K "Go to…": pages, installed mods and actions.                                                        |

Sortie réelle de la ligne de commande sur le même profil : `../cli-output-en.txt` (`mortex status`, `problems`, `clean … --check`).

## Pas produit, et pourquoi

- `dxmt-workshop` en pleine hauteur : la carte « mDLSS bridge » de l'appli affiche une phrase que le brief interdit de montrer (c'est un texte de l'appli, à relire) ; seul le haut de la page est livré.
- Téléchargements, Collections, Profils, Sauvegardes de parties : pas de données crédibles sans compte Nexus connecté (archives de quelques centaines d'octets, aucune collection, un seul profil, aucune sauvegarde). À refaire avec un vrai jeu d'essai.
- Les démos vidéo : voir `../plan-captures-demos.md`, section « État ».
- WebP 1100 px du site wSHOWCASE : non faits (le site n'est pas touché).

## À savoir avant de s'en servir

- « Space saved » et « APFS clones » valent 0 sur l'Accueil : la ligne de calcul vient d'un registre que seule la recherche de doublons remplit.
- Sur Mods, une icône d'avertissement « Mod source unknown » suit chaque version : les mods d'essai viennent de fichiers locaux, sans Nexus.
- Les agents « Found » dans `connect-agent` sont ceux installés sur ce Mac : sans conséquence privée, mais ce n'est pas un état neutre.

## Mise à jour 3.1.1 (21/12)

Refaites sur la build 3.1.1 (profil de test vierge, aucun compte, 15 mods d'exemple), en `en/` et `fr/` :
`home` (cinq contrôles « Avant de jouer », carte doublons), `resolve-conflicts` (panneau qui monte du bas), `plugins-cleaner` (confirmation du nettoyage, sans le lancer), `settings-appearance` (Réglages en une colonne, onglets) et `connect-agent` (panneau agents, accord avant chaque changement).

Mises à jour ensuite le même jour : `mods`, `time-machine`, `dxmt-workshop` (en seulement, page entière), `home-sand` (en seulement) et `palette-k`. Toutes les captures sont donc en 3.1.1 ; les démos de `videos/` aussi.

Correction du 23/12 : `fr/home.png` montrait en fait Réglages › Apparence (presque identique à `fr/settings-appearance.png`, avec le pointeur sur « Accueil » dans la barre latérale). Il est renommé `fr/settings-appearance-survol-accueil.png`. Le même jour, `fr/home.png` a été refait sur la build 3.1.6 (profil de test vierge, 14 mods d'exemple, fenêtre au format des autres captures) : il montre la nouvelle vérification « Scripts Papyrus non vérifiés » dans « Avant de jouer », et rien n'est à faire.

Défaut vu en français : le panneau « Résoudre les conflits » dit « Une problème sur une plugin » (genre à corriger : « Un problème sur un plugin »).

`en/home.png` a aussi été refait sur la 3.1.6 le 23/12, dans le même état que la française. L'ancienne version (3.1.4, 15 mods, deux conflits à résoudre) est gardée sous `en/home-3.1.4.png`.
