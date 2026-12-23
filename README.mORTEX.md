# mORTEX Mods Manager

**Français** · [English](#english)

💬 **Support & community:** [Discord](https://discord.gg/jRS4rvynx6) · _Aide et communauté : [Discord](https://discord.gg/jRS4rvynx6)_ · bugs : [GitHub Issues](https://github.com/starbudweiser/mORTEX/issues)

mORTEX est un portage macOS (Apple Silicon) non officiel de [Vortex](https://github.com/Nexus-Mods/Vortex), le gestionnaire de mods de Nexus Mods. Il gère Skyrim Special Edition lancé dans une bouteille Wine (CrossOver). Il n'est ni affilié à Nexus Mods ni approuvé par elle.

<p align="center"><img src="docs/images/mortex-home-fr.png" width="800" alt="L'Accueil de mORTEX 3.1.6 : à faire, vérifications avant de jouer, activité récente, bouteille CrossOver, Time Machine"></p>

## Démo

<p align="center"><img src="assets/demo/mortex-3.1.1-clean-undo-fr.gif" width="720" alt="Nettoyer un plugin dans mORTEX, puis revenir en arrière avec ⌘Z"></p>

Un clic nettoie un plugin, ⌘Z remet l'original.

Accueil, ⌘K « Aller à… », les mods et leur détail, nettoyage d'un plugin puis ⌘Z, « Résoudre les conflits », connexion d'un agent IA et Time Machine (51 s).

https://github.com/user-attachments/assets/53939fb7-5c2f-4f66-a25e-d70aee269055

## Ce qui fonctionne

- Détection de Skyrim SE dans les bouteilles CrossOver, lancement du jeu et des outils dans la bouteille.
- Liens `nxm://` (« Mod Manager Download »), installation de mods (`.zip`, `.7z`, `.rar`) et de FOMOD XML.
- Déploiement par liens physiques (le dossier de staging doit être sur le même volume que le jeu) et retrait propre.
- Tri automatique des plugins avec LOOT (libloot 0.29).
- Accueil : ce qui reste à faire, les vérifications avant de jouer (déploiement, ordre de chargement, SKSE64 et Address Library, scripts Papyrus, bouteille CrossOver), l'activité récente avec annulation.
- Vérification des scripts Papyrus (3.1.6) : seules les erreurs et les avertissements des scripts de vos mods sont affichés, avec la source reconstruite et la fonction en cause surlignée. Quand deux mods activés fournissent deux versions d'un même script, mORTEX indique celle que le jeu charge et ce qui change. Elle utilise pex de cecell (GPL-3.0), téléchargé seulement à votre clic, vérifié d'après son empreinte publiée et lancé en lecture seule. On le retire ou l'installe dans Réglages › Avancé › Outils.
- Nettoyeur de plugins intégré (ITM et UDR) avec sauvegarde et ⌘Z. Sur les 44 plugins comparés, il donne le même résultat que xEdit 4.1.5f (477 sur 477).
- Assistant « Résoudre les conflits » : chaque problème avec ses choix, et rien ne change avant « Appliquer ».
- Time Machine (exclusif Mac) : un point de restauration avant chaque déploiement, et la comparaison avec aujourd'hui.
- Atelier DXMT (exclusif Mac) : l'état de votre bouteille d'un coup d'œil, et un schéma du trajet d'une image jusqu'à votre Mac.
- Les fichiers en double de la bouteille peuvent devenir des clones APFS pour gagner de la place.
- ⌘K « Aller à… » pour les pages, les mods installés et les actions.
- Commande `mortex` et serveur MCP pour piloter mORTEX depuis un script ou un agent IA. L'agent demande d'abord : un panneau montre ce qu'il va faire, et un point de restauration Time Machine est pris avant.
- Thèmes sombre et sable, l'orange du logo ou six autres couleurs d'accent, tailles de 90 à 150 %, et des effets expérimentaux (tous désactivés par défaut).
- Formulaire de retour (⌘⇧B) qui montre exactement ce qui sera envoyé.

## Barre latérale à votre ordre

Saisissez une entrée de la barre latérale et faites-la monter ou descendre dans son groupe : les autres entrées glissent pour lui faire place, et l'ordre est retenu d'un lancement à l'autre. Option + clic droit sur une entrée lui donne une couleur ; « Couleur d'origine » la rend comme avant.

## Limites connues

- Scripts FOMOD en C# non pris en charge (seul le FOMOD XML l'est).
- Skyrim SE uniquement pour l'instant (le nettoyeur de plugins gère aussi Skyrim VR) ; aucune télémétrie.
- Mises à jour : mORTEX consulte les releases GitHub et propose les nouvelles versions ; rien n'est installé sans votre clic (signature et empreinte SHA-256 vérifiées, ancienne version gardée dans la Corbeille).

## Installer

**[Télécharger la dernière version notarisée](https://github.com/starbudweiser/mORTEX/releases/latest)** (`mORTEX-…-mac-arm64.zip`), la décompresser et déplacer **mORTEX.app** dans le dossier Applications. Il faut un Mac Apple Silicon avec **macOS 14 Sonoma** ou plus récent, et CrossOver pour le jeu.

## Compiler

```bash
source mac/env.sh      # Node 24 et pnpm
mac/rebuild.sh         # dépendances et addons natifs (7zz, FOMOD NativeAOT, libloot)
mac/package.sh         # construit, signe et installe mORTEX.app
```

Prérequis : Homebrew (`node@24`, `dotnet`, `cmake`), Rust (rustup), Xcode.

## Langues

Français, anglais, espagnol et italien. L'appli suit la langue préférée de votre Mac (anglais si ce n'est aucune des quatre).

Licence GPL-3.0 comme Vortex. Voir [NOTICE-mORTEX.md](NOTICE-mORTEX.md).

---

## English

mORTEX is an unofficial macOS (Apple Silicon) port of [Vortex](https://github.com/Nexus-Mods/Vortex), the Nexus Mods mod manager. It manages Skyrim Special Edition running in a Wine bottle (CrossOver). It is neither affiliated with nor endorsed by Nexus Mods.

<p align="center"><img src="docs/images/mortex-home-en.png" width="800" alt="The mORTEX 3.1.6 Home page: to do, checks before you play, recent activity, CrossOver bottle, Time Machine"></p>

### Demo

<p align="center"><img src="assets/demo/mortex-3.1.1-clean-undo-en.gif" width="720" alt="Cleaning a plugin in mORTEX, then undoing it with ⌘Z"></p>

One click cleans a plugin, ⌘Z puts the original back.

Home, ⌘K "Go to…", mods and their details, cleaning a plugin then ⌘Z, "Resolve conflicts", connecting an AI agent and Time Machine (51 s).

https://github.com/user-attachments/assets/1decc768-be1a-432d-b421-82b2a46c5dad

### What works

- Skyrim SE detection in CrossOver bottles; the game and tools launch inside the bottle.
- `nxm://` links ("Mod Manager Download"), mod installation (`.zip`, `.7z`, `.rar`) and XML FOMODs.
- Hardlink deployment (the staging folder must be on the same volume as the game) and clean purge.
- Automatic plugin sorting with LOOT (libloot 0.29).
- Home page: what is left to do, checks before you play (deployment, load order, SKSE64 and Address Library, Papyrus scripts, CrossOver bottle), recent activity with undo.
- Papyrus script check (3.1.6): only the errors and warnings in your mods' scripts are shown, with the rebuilt source and the function at fault highlighted. When two enabled mods provide different versions of the same script, mORTEX says which one the game loads and what changes. It uses pex by cecell (GPL-3.0), downloaded only when you click, checked against its published fingerprint and run read-only. Remove or install it in Settings › Advanced › Tools.
- Built-in plugin cleaner (ITM and UDR) with a backup and ⌘Z. On the 44 plugins compared, it gives the same result as xEdit 4.1.5f (477 out of 477).
- "Resolve conflicts" assistant: every problem with its choices, and nothing changes before "Apply".
- Time Machine (Mac only): a restore point before each deployment, and a comparison with today.
- DXMT workshop (Mac only): your bottle checked at a glance, and a diagram of how a frame reaches your Mac.
- Duplicate files in the bottle can be turned into APFS clones to save space.
- ⌘K "Go to…" for pages, installed mods and actions.
- `mortex` command and an MCP server to drive mORTEX from a script or an AI agent. The agent asks first: a panel shows what it will do, and a Time Machine restore point is taken before.
- Dark and sand themes, the logo orange or six other accent colours, sizes from 90 to 150 %, and experimental effects (all off by default).
- Feedback form (⌘⇧B) that shows exactly what will be sent.

### Sidebar in your order

Grab a sidebar entry and move it up or down within its group; the other entries slide aside to make room, and the order is kept between launches. Option + right-click an entry to give it a colour; "Original colour" puts it back.

### Known limits

- C# FOMOD scripts are not supported (XML FOMOD only).
- Skyrim SE only for now (the plugin cleaner also handles Skyrim VR); no telemetry.
- Updates: mORTEX checks the GitHub releases and offers new versions; nothing is installed without your click (signature and SHA-256 verified, previous version kept in the Trash).

### Install

**[Download the latest notarized release](https://github.com/starbudweiser/mORTEX/releases/latest)** (`mORTEX-…-mac-arm64.zip`), unzip it and move **mORTEX.app** to your Applications folder. Requires an Apple Silicon Mac with **macOS 14 Sonoma** or later, and CrossOver for the game.

### Build

```bash
source mac/env.sh      # Node 24 and pnpm
mac/rebuild.sh         # dependencies and native addons (7zz, FOMOD NativeAOT, libloot)
mac/package.sh         # builds, signs and installs mORTEX.app
```

Requirements: Homebrew (`node@24`, `dotnet`, `cmake`), Rust (rustup), Xcode.

### Languages

English, French, Spanish and Italian. The app follows your Mac's preferred language automatically (English if it is none of these four).

GPL-3.0 licensed, like Vortex. See [NOTICE-mORTEX.md](NOTICE-mORTEX.md).
