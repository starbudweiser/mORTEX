# mORTEX 3.1.8 user guide

mORTEX is an unofficial macOS port of Vortex, the Nexus Mods mod manager. It manages Skyrim Special Edition running in a CrossOver bottle. It is neither affiliated with nor endorsed by Nexus Mods.

## Install

You need an Apple Silicon Mac with macOS 14 Sonoma or later, CrossOver, and Skyrim Special Edition installed in a bottle.

1. Download the latest notarized release from [Releases](https://github.com/starbudweiser/mORTEX/releases/latest).
2. Unzip it and move mORTEX.app to Applications.
3. Open the Games page and manage Skyrim SE, which mORTEX detects in your bottles.
4. To download from Nexus Mods, open the account menu and paste the personal API key from the site's API keys page.

Hardlink deployment needs the mods folder on the same disk as the game.

## Home

![Home](img/accueil-en.png)

Home gathers what is left to do, the checks before you play, recent activity with undo, the state of the bottle, the latest Time Machine point and downloads. PLAY is at the top right.

## Mods

![Mods](img/mods-en.png)

- "Add a mod" takes a file, a link, Nexus Mods, or several archives (.zip, .7z, .rar) dropped together. XML FOMOD installers are supported, C# FOMOD scripts are not.
- On nexusmods.com, "Mod Manager Download" sends the file to mORTEX.
- Deploy puts the enabled mods in the game, purge removes them. Pick the method (hardlinks or APFS clones) in Settings › Deployment.
- During a FOMOD, mORTEX warns before copying if a chosen SKSE DLL will not load on your game.
- Downloads: paste an nxm:// link, drop an archive, pause, clear the finished ones.
- Collections: paste a collection link or browse Nexus Mods, signed in.
- Profiles: each keeps its own mod list and load order, and can start empty or copy another one.

## Plugins and conflicts

![Resolve conflicts](img/conflits-en.png)

"Sort with LOOT" orders the plugins. "Resolve conflicts" handles missing or disabled masters, incompatibilities and LOOT errors. Nothing changes before "Apply", and ⌘Z undoes it.

The built-in cleaner removes records identical to the master and restores deleted references. The original is backed up and ⌘Z puts it back. Deleted navmeshes are reported and have to be fixed by hand. It handles Skyrim SE and Skyrim VR.

## Before you play

mORTEX checks deployment, load order, SKSE64 and Address Library, SKSE plugins, Papyrus scripts and the bottle. Script reading uses pex by cecell (GPL-3.0), downloaded when you click, checked against its fingerprint and run read-only.

The Save games page reads the plugins and scripts of each savegame without changing it, and shows "Ready", missing plugins or orphan scripts. Before you uninstall a mod your current game uses, mORTEX says so and takes a Time Machine point.

## Going back

![Time Machine](img/timemachine-en.png)

A restore point is taken before each deployment. All points from the last 24 hours are kept, then one per day up to 14 days. Restoring replaces your mod list, after a new point is taken. Game, mods and bottle must be on the same APFS disk.

The Game versions tab keeps copies (APFS clones) of Skyrim SE's own files after a game of more than 5 minutes without a crash. If SkyrimSE.exe has changed, mORTEX says so at launch and before PLAY, and can put the kept version back. It downloads nothing from Steam.

## Made for the Mac

- DXMT workshop: checks the bottle, the graphics backend and the related components without changing anything.
- Settings editor: Skyrim SE INI settings and keyboard controls, with a confirmation and a backup before writing.
- Files: searches the files the game sees, archives included, shows which mod provides them, and extracts them.
- Duplicates: duplicate files in the bottle can be turned into APFS clones.

## AI agents and command line

![Connect an AI agent](img/agents-en.png)

Account menu or ⌘K, "Connect an AI agent…": Claude Code, Claude Desktop, Cursor, Codex, VS Code or Windsurf. The MCP server listens on this Mac only and has 68 tools. The agent asks for your approval before every change. Details in [docs/agents.md](../../docs/agents.md).

## Shortcuts

| Keys       | Effect                                        |
| ---------- | --------------------------------------------- |
| ⌘K         | Go to… (pages, mods, actions)                 |
| ⌘Z         | Undo a cleaning or a conflict resolution      |
| ⌘⇧B        | Send feedback, after seeing what will be sent |
| ⌘+, ⌘−, ⌘0 | Interface size                                |

## Troubleshooting

- Deployment is not possible: put the mods folder on the game's disk, or choose APFS clones (same APFS disk).
- Chrome links do not open mORTEX: Settings › Downloads, "Repair" under "Links in Chrome", with Chrome closed.
- Updating: Settings › General. Nothing installs without your click.
- Help: [Discord](https://discord.gg/jRS4rvynx6) and [GitHub Issues](https://github.com/starbudweiser/mORTEX/issues).

mORTEX is released under the GPL-3.0 license. No telemetry.
