# Driving mORTEX from the terminal and from AI agents

🇬🇧 English · 🇫🇷 [Français](#français)

mORTEX ships a command line, `mortex`, and an MCP server, `mortex mcp`. Everything you do in the window can be scripted or handed to an AI agent: installing mods and collections, answering the app's questions, FOMOD installers, load order, file conflicts, deploying, Time Machine restore points, starting the game and reading its crash reports.

No API key is involved. The server runs on your Mac and talks to the running app over `127.0.0.1`, with a token mORTEX draws at every launch and keeps in its data folder (`mortex-control.json`, readable by you only). Nothing listens on the network. The agent keeps its own account (Claude, Cursor, Codex…), and mORTEX starts in the background if it is not running.

## Connect an agent

In mORTEX, open **Connect an AI agent…** from the account menu (top right) or from ⌘K. Each agent found on the Mac gets a **Connect** button that writes the MCP entry into its own configuration. **Remove** takes it out again. Supported: Claude Code, Claude Desktop, Cursor, Codex, VS Code and Windsurf. **Copy the configuration** gives the JSON for any other agent:

```json
{
    "mcpServers": {
        "mortex": {
            "command": "/Applications/mORTEX.app/Contents/Resources/cli/mortex",
            "args": ["mcp"]
        }
    }
}
```

Use the path of your own copy of mORTEX. The same screen installs the `mortex` command as a link in `~/.local/bin`.

## Command line

```bash
mortex status
mortex collection install https://www.nexusmods.com/games/skyrimspecialedition/collections/mnvd02
mortex collection progress
mortex dialogs
mortex answer Continue
mortex conflicts --unresolved
mortex suggested --deploy
mortex problems
mortex fix --all
mortex clean Dawnguard.esm --check
mortex play
mortex crashes --limit 3
```

`mortex help` lists the commands, `mortex tools-list` lists all 64 tools, and `mortex call <tool> key=value…` runs any of them. Add `--json` for machine-readable output. Commands that destroy or replace something (`uninstall`, `profile delete`, `restore`) only run with `--yes`; through MCP they need `confirm: true`.

## What an agent can do

| Area                | Tools                                                                                                                                                                                                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview            | status, games, profiles, settings, state (any part of the app state, secrets hidden), log, screenshot of the window                                                                                                                                                                       |
| Mods                | list, enable or disable, install from an archive or a link, uninstall, check and install updates                                                                                                                                                                                          |
| Collections         | install from a link or a slug, progress, pause, resume                                                                                                                                                                                                                                    |
| Questions on screen | list and answer dialogs, list notifications and press their buttons, drive FOMOD installers step by step                                                                                                                                                                                  |
| Conflicts           | file conflicts between mods, set an order rule, apply the app's suggestions                                                                                                                                                                                                               |
| Plugins             | list, enable or disable, move, LOOT sort, light (ESL) flag                                                                                                                                                                                                                                |
| Plugin problems     | the conflict assistant: missing masters, incompatible plugins, LOOT errors, each with its choices; apply one choice or every suggested one, and undo                                                                                                                                      |
| SKSE                | which SKSE plugins will not load with the installed game and SKSE versions, read from each DLL with SKSE's own rules, and the mod providing them                                                                                                                                          |
| Cleaning            | count or remove identical-to-master records and deleted references (Skyrim SE and VR only for now: the schema and the xEdit comparison are validated for them. mORTEX will open to other games later; the work is reserved for Skyrim while the app matures), undo from the kept original |
| Game                | deploy, start the game or a tool, CrossOver bottle health, sKYCRASH crash reports                                                                                                                                                                                                         |
| Safety              | Time Machine restore points: list, create, restore                                                                                                                                                                                                                                        |

**Approval.** Reading is free. When "Ask for my approval before every change" is on (the default, in Connect an AI agent), every change waits in the mORTEX window for Apply or Refuse. mORTEX takes a Time Machine restore point just before, and the user can undo the whole change set in one click. Agents should group related changes with `mortex_propose_changes` and give their reason. A refused change returns an error and nothing is changed.

A typical test run, done by an agent without a click: install a collection, answer its option dialog, wait for `collection progress` to reach the end, settle the file conflicts and the plugin problems, clean the plugins that need it, deploy, start the game, then read the crash reports and the log.

---

## Français

mORTEX comprend une ligne de commande, `mortex`, et un serveur MCP, `mortex mcp`. Tout ce qui se fait dans la fenêtre peut être automatisé dans un script ou confié à un agent IA : installer des mods et des collections, répondre aux questions de l'appli, passer les installateurs FOMOD, régler l'ordre de chargement, les conflits de fichiers et les problèmes de plugins, nettoyer les plugins, déployer, gérer les points Time Machine, lancer le jeu et lire ses rapports de plantage.

Aucune clé d'API. Le serveur tourne sur votre Mac et parle à l'appli en marche par `127.0.0.1`, avec un jeton que mORTEX tire à chaque lancement et range dans son dossier de données (`mortex-control.json`, lisible par vous seul). Rien n'écoute sur le réseau. L'agent garde son propre compte (Claude, Cursor, Codex…), et mORTEX démarre en arrière-plan s'il n'est pas ouvert.

**Brancher un agent :** dans mORTEX, menu du compte (en haut à droite) ou ⌘K, **Connecter un agent IA…**. Chaque agent présent sur le Mac a un bouton **Connecter** qui ajoute l'entrée MCP à sa propre configuration ; **Retirer** l'enlève. Agents pris en charge : Claude Code, Claude Desktop, Cursor, Codex, VS Code, Windsurf. **Copier la configuration** donne le JSON pour tout autre agent. Le même écran installe la commande `mortex` (lien dans `~/.local/bin`).

**Ligne de commande :** `mortex help` donne les commandes, `mortex tools-list` les 64 outils, `mortex call <outil> clé=valeur…` en lance n'importe lequel, `--json` rend une sortie lisible par une machine. Désinstaller, supprimer un profil ou restaurer un point demande `--yes` (et `confirm: true` par MCP).

**Accord :** l'agent lit tout librement. Tant que « Demander mon accord avant chaque changement » est actif (par défaut, dans Connecter un agent IA), chaque changement attend « Appliquer » ou « Refuser » dans la fenêtre de mORTEX, avec un point Time Machine juste avant : tout le lot s'annule en un clic. `mortex skse` (outil `mortex_check_skse_plugins`) dit quels plugins SKSE ne se chargeront pas et pourquoi.
