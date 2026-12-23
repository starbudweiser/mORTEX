<p align="center"><img src="assets/mORTEX_1024.png" width="128" alt="mORTEX"></p>

# mORTEX

[![Listed on OpenMacApps](https://openmacapps.com/badge.svg)](https://openmacapps.com/apps/mortex/) [![Latest release](https://img.shields.io/github/v/release/starbudweiser/mORTEX)](https://github.com/starbudweiser/mORTEX/releases/latest) [![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue)](LICENSE.md)

**Unofficial macOS port of the Vortex mod manager, for Skyrim Special Edition running under CrossOver.**

🇬🇧 English · 🇫🇷 [Français](#français)

## About

mORTEX is an unofficial macOS (Apple Silicon) port of [Vortex](https://github.com/Nexus-Mods/Vortex), the Nexus Mods mod manager. It manages Skyrim Special Edition running in a Wine bottle (CrossOver). It is neither affiliated with nor endorsed by Nexus Mods.

mORTEX Mods Manager is maintained by Starbudweiser & Claude Code (Anthropic). GPL-3.0 License, like Vortex. Provided as is, without warranty of any kind. See **About mORTEX** in the app menu.

<p align="center"><img src="docs/images/mortex-home-en.png" width="800" alt="The mORTEX 3.1.6 Home page: to do, checks before you play, recent activity, CrossOver bottle, Time Machine"></p>

## Demo

Home, ⌘K "Go to…", mods and their details, cleaning a plugin then ⌘Z, "Resolve conflicts", connecting an AI agent and Time Machine (51 s).

https://github.com/user-attachments/assets/1decc768-be1a-432d-b421-82b2a46c5dad

## Features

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

## Install

**[Download the latest notarized release](https://github.com/starbudweiser/mORTEX/releases/latest)** (`mORTEX-…-mac-arm64.zip`), unzip it and move **mORTEX.app** to your Applications folder. Requires an Apple Silicon Mac with **macOS 14 Sonoma** or later, and CrossOver for the game.

## Build

```bash
source mac/env.sh      # Node 24 and pnpm
mac/rebuild.sh         # dependencies and native addons (7zz, FOMOD NativeAOT, libloot)
mac/package.sh         # builds, signs and installs mORTEX.app
```

Requirements: Homebrew (`node@24`, `dotnet`, `cmake`), Rust (rustup), Xcode.

## Languages

English, French, Spanish and Italian. The app follows your Mac's preferred language automatically (English if it is none of these four).

## Support

💬 Help and community: [Skyrim Mac Toolkit Discord](https://discord.gg/jRS4rvynx6) · bug reports: [GitHub Issues](https://github.com/starbudweiser/mORTEX/issues). Please do not report mORTEX issues to Nexus Mods or the Vortex team.

## License

GPL-3.0 licensed, like Vortex. See [NOTICE-mORTEX.md](NOTICE-mORTEX.md). Third-party components added for macOS (7-Zip, The Unarchiver, libloot, fomod-installer, node-loot) are listed with their licences in [NOTICE-mORTEX.md](NOTICE-mORTEX.md).

## Based on Vortex

mORTEX is a derivative work of [Vortex](https://github.com/Nexus-Mods/Vortex) © Black Tree Gaming Ltd. / Nexus Mods, released under the [GPL-3.0](https://github.com/Nexus-Mods/Vortex/blob/master/LICENSE.md) license. "Nexus Mods" and "Vortex" are their owners' trademarks.

<details>
<summary>Original Vortex README</summary>

<p align="center">
  <img src=".github/assets/github_readme_title.png" alt="Vortex Mod Manager title banner"/>
</p>

<p align="center">  
<a href="https://discord.gg/nexusmods"><img src="https://img.shields.io/badge/Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord"></a>
<a href="https://twitter.com/nexussites"><img src="https://img.shields.io/badge/twitter-000000?style=for-the-badge&logo=x&logoColor=white" alt="X (formally Twitter)"></a>
<a href="https://www.youtube.com/c/NexusModsYT"><img src="https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube"></a>
<a href="https://www.instagram.com/nexusmodsofficial/"><img src="https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white" alt="Instagram"></a>
<a href="https://www.reddit.com/r/nexusmods/"><img src="https://img.shields.io/badge/Reddit-FF4500?style=for-the-badge&logo=reddit&logoColor=white" alt="Reddit"></a>
<a href="https://www.facebook.com/nexussites/"><img src="https://img.shields.io/badge/Facebook-1877F2?style=for-the-badge&logo=facebook&logoColor=white" alt="Facebook"></a>
</p>

#### Introduction

Vortex is the current mod manager from Nexus Mods. It is designed to make modding your game as simple as possible for new users, while still providing enough control for more experienced veterans of the modding scene.

Our approach with Vortex aims to take complex tasks such as sorting your load order or managing your mod files and automate as much of the process as possible with the goal of having you achieve a stable modded game with minimal effort. We want to help you spend less time modding and more time playing your games.

#### Features

- **Multi-game Support** - with mod support for over 250 different games and counting, Vortex is the most versatile mod manager available. This includes games such as [Skyrim](https://www.nexusmods.com/skyrimspecialedition), [Fallout 3](https://www.nexusmods.com/fallout3), [Fallout 4](https://www.nexusmods.com/fallout4), [Fallout: New Vegas](https://www.nexusmods.com/newvegas/), [Cyberpunk 2077](https://www.nexusmods.com/cyberpunk2077/), [Baldur's Gate 3](https://www.nexusmods.com/baldursgate3/), [Starfield](https://www.nexusmods.com/starfield/), [Stardew Valley](https://www.nexusmods.com/stardewvalley/), [Bannerlord](https://www.nexusmods.com/mountandblade2bannerlord), [Witcher 3](https://www.nexusmods.com/witcher3), [Elden Ring](https://www.nexusmods.com/eldenring), [The Sims 4](https://www.nexusmods.com/thesims4), [Monster Hunter: World](https://www.nexusmods.com/monsterhunterworld), [Oblivion](https://www.nexusmods.com/oblivion), [Palworld](https://www.nexusmods.com/palworld), [Blade & Sorcery](https://www.nexusmods.com/bladeandsorcery), [Valheim](https://www.nexusmods.com/valheim), [Hogwarts Legacy](https://www.nexusmods.com/hogwartslegacy/), [7 Days to Die](https://www.nexusmods.com/7daystodie/).

- **Close integration with Nexus Mods** - Vortex is designed to seamlessly interact with Nexus Mods, allowing you to easily find, install, and play mods from our site, learn about new files and catch the latest news.

- **Modding made easy** - The built-in auto-sorting system manages your load order and helps you to resolve mod conflicts with powerful, yet easy to use plugin management features.

- **Mod Profiles** - Easily set up, switch between, and manage independent mod profiles, enabling you to use exactly the combination of mods that you want for a particular playthrough.

- **Modern, Easy-to-use UI** - Featuring a fully customisable interface, Vortex allows you to quickly and easily access tools and manage your games, plugins, downloads and save games.

- **Extensions and Plugins** - Vortex is released under a GPL-3.0 License, giving our community the ability to write extensions and frameworks which can then interact with Vortex, continually adding to its functionality.

#### Getting Started

To get started, Vortex can be downloaded from [Nexus Mods](https://www.nexusmods.com/site/mods/1?tab=files) or from [GitHub](https://github.com/Nexus-Mods/Vortex/releases/latest). After the installer has been downloaded, just run it and follow the instructions.

Additional information on Vortex and guides can be found in the [Vortex Wiki](https://github.com/Nexus-Mods/Vortex/wiki).

#### Resources

- [Download Vortex](https://www.nexusmods.com/site/mods/1?tab=files) from Nexus Mods
- [GitHub](https://github.com/Nexus-Mods/Vortex) for source code, issues, and pull requests.
- [Vortex Forum](https://forums.nexusmods.com/index.php?/forum/4306-vortex-support/) or [Discord](https://discord.gg/nexusmods) for support and discussions with the community and the team.
- [Vortex Wiki](https://github.com/Nexus-Mods/Vortex/wiki) for knowledge base, articles and troubleshooting

#### Contributing

The majority of Vortex code is open-source. We are committed to a transparent development process and highly appreciate any contributions. Whether you are helping us fix bugs, proposing new features, improving our documentation or spreading the word - we would love to have you as a part of the Vortex community.

- Bug Report: If you see an error message or encounter an issue while using our application, please create a [bug report](https://github.com/Nexus-Mods/Vortex/issues/new?assignees=&labels=&projects=&template=bug_report.md&title=).
- Feature Request: If you have an idea or if there is a capability that is missing and would make development easier and more robust, please submit a [feature request](https://github.com/Nexus-Mods/Vortex/issues/new?assignees=&labels=&projects=&template=feature_request.md&title=).
- Pull Request: Read [CONTRIBUTING.md](CONTRIBUTING.md) first. We are in the middle of large foundational changes and can only take small pull requests at the moment, so check with us before starting anything big.

#### Developing

To build and run Vortex from source, start with [CONTRIBUTING.md](./CONTRIBUTING.md). It covers setup for each platform, the build/run/hot-reload workflow, debugging, and packaging. Deeper guides (debugging, packaging, the auto-updater, release process) are indexed in [docs/README.md](./docs/README.md).

#### License

This project is licensed under the [GPL-3.0](https://github.com/Nexus-Mods/Vortex/blob/master/LICENSE.md) license.

</details>

---

## Français

**Portage macOS non officiel du gestionnaire de mods Vortex, pour Skyrim Special Edition sous CrossOver.**

💬 Aide et communauté : [Discord du Skyrim Mac Toolkit](https://discord.gg/jRS4rvynx6) · bugs : [GitHub Issues](https://github.com/starbudweiser/mORTEX/issues). Merci de ne pas signaler les problèmes de mORTEX à Nexus Mods ni à l'équipe de Vortex.

mORTEX est un portage macOS (Apple Silicon) non officiel de [Vortex](https://github.com/Nexus-Mods/Vortex), le gestionnaire de mods de Nexus Mods. Il gère Skyrim Special Edition lancé dans une bouteille Wine (CrossOver). Il n'est ni affilié à Nexus Mods ni approuvé par elle.

<p align="center"><img src="docs/images/mortex-home-fr.png" width="800" alt="L'Accueil de mORTEX 3.1.6 : à faire, vérifications avant de jouer, activité récente, bouteille CrossOver, Time Machine"></p>

### Démo

Accueil, ⌘K « Aller à… », les mods et leur détail, nettoyage d'un plugin puis ⌘Z, « Résoudre les conflits », connexion d'un agent IA et Time Machine (51 s).

https://github.com/user-attachments/assets/53939fb7-5c2f-4f66-a25e-d70aee269055

### Ce qui fonctionne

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

### Barre latérale à votre ordre

Saisissez une entrée de la barre latérale et faites-la monter ou descendre dans son groupe : les autres entrées glissent pour lui faire place, et l'ordre est retenu d'un lancement à l'autre. Option + clic droit sur une entrée lui donne une couleur ; « Couleur d'origine » la rend comme avant.

### Limites connues

- Scripts FOMOD en C# non pris en charge (seul le FOMOD XML l'est).
- Skyrim SE uniquement pour l'instant (le nettoyeur de plugins gère aussi Skyrim VR) ; aucune télémétrie.
- Mises à jour : mORTEX consulte les releases GitHub et propose les nouvelles versions ; rien n'est installé sans votre clic (signature et empreinte SHA-256 vérifiées, ancienne version gardée dans la Corbeille).

### Installer

**[Télécharger la dernière version notarisée](https://github.com/starbudweiser/mORTEX/releases/latest)** (`mORTEX-…-mac-arm64.zip`), la décompresser et déplacer **mORTEX.app** dans le dossier Applications. Il faut un Mac Apple Silicon avec **macOS 14 Sonoma** ou plus récent, et CrossOver pour le jeu.

### Compiler

```bash
source mac/env.sh      # Node 24 et pnpm
mac/rebuild.sh         # dépendances et addons natifs (7zz, FOMOD NativeAOT, libloot)
mac/package.sh         # construit, signe et installe mORTEX.app
```

Prérequis : Homebrew (`node@24`, `dotnet`, `cmake`), Rust (rustup), Xcode.

### Langues

Français, anglais, espagnol et italien. L'appli suit la langue préférée de votre Mac (anglais si ce n'est aucune des quatre).

### Licence

Licence GPL-3.0 comme Vortex. Voir [NOTICE-mORTEX.md](NOTICE-mORTEX.md).
