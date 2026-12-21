# mORTEX Mods Manager

**Français** · [English](#english)

💬 **Support & community:** [Discord](https://discord.gg/jRS4rvynx6) · _Aide et communauté : [Discord](https://discord.gg/jRS4rvynx6)_

mORTEX est un portage macOS (Apple Silicon) non officiel de [Vortex](https://github.com/Nexus-Mods/Vortex), le gestionnaire de mods de Nexus Mods. Il gère Skyrim Special Edition lancé dans une bouteille Wine (CrossOver). Il n'est ni affilié à Nexus Mods ni approuvé par elle.

## Démo

<p align="center"><img src="assets/demo/mortex-3.1.1-clean-undo-fr.gif" width="720" alt="Nettoyer un plugin dans mORTEX, puis revenir en arrière avec ⌘Z"></p>

Un clic nettoie un plugin, ⌘Z remet l'original.

## Ce qui fonctionne

- Détection de Skyrim SE dans les bouteilles CrossOver, lancement du jeu et des outils dans la bouteille.
- Liens `nxm://` (« Mod Manager Download »), installation de mods (`.zip`, `.7z`, `.rar`) et de FOMOD XML.
- Déploiement par liens physiques (le dossier de staging doit être sur le même volume que le jeu) et retrait propre.
- Tri automatique des plugins avec LOOT (libloot 0.29).

## Barre latérale à votre ordre

Saisissez une entrée de la barre latérale et faites-la monter ou descendre dans son groupe (Jeu, Outils, Application) : elle décolle (contour orange, ombre portée), suit le curseur, et les autres entrées glissent pour lui faire place. L'ordre est retenu d'un lancement à l'autre.

Option + clic droit sur une entrée ouvre une petite palette pour lui donner une couleur ; « Couleur d'origine » la rend comme avant.

<img src="docs/images/mortex-barre-laterale-couleur.png" alt="Palette de couleur d'une entrée de la barre latérale" width="360">

<img src="docs/images/mortex-barre-laterale-deplacer.png" alt="Barre latérale pendant le déplacement d'une entrée" width="215">

## Installer

```bash
source mac/env.sh      # Node 24 et pnpm
mac/rebuild.sh         # dépendances et addons natifs (7zz, FOMOD NativeAOT, libloot)
mac/package.sh         # construit, signe et installe mORTEX.app
```

Prérequis : Homebrew (`node@24`, `dotnet`, `cmake`), Rust (rustup), Xcode.

## Limites connues

- Scripts FOMOD en C# non pris en charge (seul le FOMOD XML l'est).
- Skyrim SE uniquement pour l'instant ; pas de mise à jour automatique ni de télémétrie.

Licence GPL-3.0 comme Vortex. Voir [NOTICE-mORTEX.md](NOTICE-mORTEX.md).

---

## English

mORTEX is an unofficial macOS (Apple Silicon) port of [Vortex](https://github.com/Nexus-Mods/Vortex), the Nexus Mods mod manager. It manages Skyrim Special Edition running in a Wine bottle (CrossOver). It is neither affiliated with nor endorsed by Nexus Mods.

### Demo

<p align="center"><img src="assets/demo/mortex-3.1.1-clean-undo-en.gif" width="720" alt="Cleaning a plugin in mORTEX, then undoing it with ⌘Z"></p>

One click cleans a plugin, ⌘Z puts the original back.

### What works

- Skyrim SE detection in CrossOver bottles; the game and tools launch inside the bottle.
- `nxm://` links ("Mod Manager Download"), mod installation (`.zip`, `.7z`, `.rar`) and XML FOMODs.
- Hardlink deployment (the staging folder must be on the same volume as the game) and clean purge.
- Automatic plugin sorting with LOOT (libloot 0.29).

### Sidebar in your order

Grab a sidebar entry and move it up or down within its group (Game, Tools, Application); it lifts off (orange outline, drop shadow), follows the pointer, and the other entries slide aside to make room. The order is kept between launches.

Option + right-click an entry to open a small palette and give it a colour; "Original colour" puts it back.

<img src="docs/images/mortex-barre-laterale-couleur.png" alt="Colour palette of a sidebar entry" width="360">

<img src="docs/images/mortex-barre-laterale-deplacer.png" alt="Sidebar while an entry is being moved" width="215">

### Build

```bash
source mac/env.sh      # Node 24 and pnpm
mac/rebuild.sh         # dependencies and native addons (7zz, FOMOD NativeAOT, libloot)
mac/package.sh         # builds, signs and installs mORTEX.app
```

Requirements: Homebrew (`node@24`, `dotnet`, `cmake`), Rust (rustup), Xcode.

### Known limits

- C# FOMOD scripts are not supported (XML FOMOD only).
- Skyrim SE only for now; no auto-update and no telemetry.

GPL-3.0 licensed, like Vortex. See [NOTICE-mORTEX.md](NOTICE-mORTEX.md).
