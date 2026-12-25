# Guide de l'utilisateur mORTEX 3.1.8

mORTEX est un portage macOS non officiel de Vortex, le gestionnaire de mods de Nexus Mods. Il gère Skyrim Special Edition lancé dans une bouteille CrossOver. Il n'est ni affilié à Nexus Mods ni approuvé par elle.

## Installer

Il faut un Mac Apple Silicon sous macOS 14 Sonoma ou plus récent, CrossOver et Skyrim Special Edition installé dans une bouteille.

1. Téléchargez la dernière version notarisée depuis les [Releases](https://github.com/starbudweiser/mORTEX/releases/latest).
2. Décompressez-la et déplacez mORTEX.app dans Applications.
3. Ouvrez la page Jeux et gérez Skyrim SE, que mORTEX détecte dans vos bouteilles.
4. Pour télécharger depuis Nexus Mods, ouvrez le menu du compte et collez la clé API personnelle prise sur la page des clés API du site.

Le déploiement par liens physiques demande que le dossier des mods soit sur le même disque que le jeu.

## L'Accueil

![Accueil](img/accueil-fr.png)

L'Accueil réunit ce qui reste à faire, les vérifications avant de jouer, l'activité récente avec annulation, l'état de la bouteille, le dernier point Time Machine et les téléchargements. JOUER est en haut à droite.

## Les mods

![Mods](img/mods-fr.png)

- « Ajouter un mod » accepte un fichier, un lien, Nexus Mods ou plusieurs archives (.zip, .7z, .rar) déposées ensemble. Les installateurs FOMOD XML sont pris en charge, pas les scripts FOMOD en C#.
- Sur nexusmods.com, « Mod Manager Download » envoie le fichier à mORTEX.
- Déployer met les mods activés dans le jeu, la purge les retire. La méthode (liens physiques ou clones APFS) se choisit dans Réglages › Déploiement.
- Pendant un FOMOD, mORTEX prévient avant la copie si une DLL SKSE choisie ne se chargera pas sur votre jeu.
- Téléchargements : coller un lien nxm://, déposer une archive, mettre en pause, effacer les terminés.
- Collections : collez le lien d'une collection ou parcourez Nexus Mods, compte connecté.
- Profils : chacun garde sa liste de mods et son ordre de chargement, et peut partir de zéro ou copier un autre profil.

## Plugins et conflits

![Résoudre les conflits](img/conflits-fr.png)

« Trier avec LOOT » ordonne les plugins. « Résoudre les conflits » traite les maîtres manquants ou désactivés, les incompatibilités et les erreurs LOOT. Rien ne change avant « Appliquer », et ⌘Z annule.

Le nettoyeur intégré retire les enregistrements identiques au maître et rétablit les références supprimées. L'original est sauvegardé et ⌘Z le remet. Les navmesh supprimés sont signalés et restent à corriger à la main. Il gère Skyrim SE et Skyrim VR.

## Avant de jouer

mORTEX vérifie le déploiement, l'ordre de chargement, SKSE64 et Address Library, les plugins SKSE, les scripts Papyrus et la bouteille. La lecture des scripts utilise pex, de cecell (GPL-3.0), téléchargé à votre clic, contrôlé par son empreinte et lancé en lecture seule.

La page Sauvegardes lit les plugins et les scripts de chaque sauvegarde sans la modifier, et indique « Prête », des plugins manquants ou des scripts orphelins. Avant de désinstaller un mod utilisé par la partie en cours, mORTEX le signale et prend un point Time Machine.

## Revenir en arrière

![Time Machine](img/timemachine-fr.png)

Un point de restauration est pris avant chaque déploiement. Tous ceux des dernières 24 h sont gardés, puis un par jour jusqu'à 14 jours. Restaurer remplace votre liste de mods, après un nouveau point. Le jeu, les mods et la bouteille doivent être sur le même disque APFS.

L'onglet Versions du jeu garde des copies (clones APFS) des fichiers de Skyrim SE après une partie de plus de 5 minutes sans plantage. Si SkyrimSE.exe a changé, mORTEX le dit à l'ouverture et avant JOUER, et peut remettre la version gardée. Il ne télécharge rien chez Steam.

## Propre au Mac

- Atelier DXMT : vérifie la bouteille, le moteur graphique et les composants utiles, sans rien modifier.
- Éditeur de réglages : réglages des INI de Skyrim SE et touches du clavier, avec confirmation et copie avant écriture.
- Fichiers : recherche parmi les fichiers vus par le jeu, archives comprises, avec le mod qui les fournit, et extraction.
- Doublons : les fichiers en double de la bouteille peuvent devenir des clones APFS.

## Agents IA et ligne de commande

![Connecter un agent IA](img/agents-fr.png)

Menu du compte ou ⌘K, « Connecter un agent IA… » : Claude Code, Claude Desktop, Cursor, Codex, VS Code ou Windsurf. Le serveur MCP n'écoute que sur ce Mac et propose 68 outils. L'agent demande votre accord avant chaque changement. Détail dans [docs/agents.md](../../docs/agents.md).

## Raccourcis

| Touches    | Effet                                              |
| ---------- | -------------------------------------------------- |
| ⌘K         | Aller à… (pages, mods, actions)                    |
| ⌘Z         | Annuler un nettoyage ou une résolution de conflits |
| ⌘⇧B        | Envoyer un retour, après avoir vu ce qui part      |
| ⌘+, ⌘−, ⌘0 | Taille de l'interface                              |

## Dépannage

- Déploiement impossible : placez le dossier des mods sur le disque du jeu, ou choisissez les clones APFS (même disque APFS).
- Les liens de Chrome n'ouvrent pas mORTEX : Réglages › Téléchargements, « Réparer » sur « Liens dans Chrome », Chrome fermé.
- Mise à jour : Réglages › Général. Rien ne s'installe sans votre clic.
- Aide : [Discord](https://discord.gg/jRS4rvynx6) et [GitHub Issues](https://github.com/starbudweiser/mORTEX/issues).

mORTEX est publié sous licence GPL-3.0. Aucune télémétrie.
