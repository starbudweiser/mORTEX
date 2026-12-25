#!/usr/bin/env node
// mORTEX command line and MCP server.
//
//   mortex <command> [arguments] [--json]     drive mORTEX from a terminal or a script
//   mortex mcp                                MCP server (stdio) for AI agents
//
// Both talk to the running app through its local control API: 127.0.0.1 only, a token drawn
// at every launch, read from mortex-control.json in the app's data folder. If mORTEX is not
// running it is started in the background (never brought to the front).
// No dependency: runs on the Node engine bundled in mORTEX.app (ELECTRON_RUN_AS_NODE).

import { execFile } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

/** Version de l'appli qui contient la CLI (Info.plist), à défaut celle du dépôt. */
function appVersion() {
  const candidates = [
    path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "Info.plist"),
    path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "package.json"),
  ];
  for (const file of candidates) {
    try {
      const text = fs.readFileSync(file, "utf8");
      const plist = text.match(
        /<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)<\/string>/,
      );
      if (plist) return plist[1];
      const pkg = JSON.parse(text);
      if (typeof pkg.version === "string") return pkg.version;
    } catch {
      // fichier absent : candidat suivant
    }
  }
  return "dev";
}
const VERSION = appVersion();
const BUNDLE_ID = "fr.stephan.mortex";
const SUPPORT_DIRS = [
  process.env.MORTEX_SUPPORT_DIR,
  path.join(os.homedir(), "Library", "Application Support", "Vortex"),
  path.join(os.homedir(), "Library", "Application Support", "mORTEX"),
  path.join(os.homedir(), "Library", "Application Support", "@vortex", "main"),
].filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ control API

function readControl() {
  for (const dir of SUPPORT_DIRS) {
    try {
      const info = JSON.parse(fs.readFileSync(path.join(dir, "mortex-control.json"), "utf8"));
      process.kill(info.pid, 0);
      return info;
    } catch {
      // absent or stale
    }
  }
  return null;
}

function appPath() {
  if (process.env.MORTEX_APP) return process.env.MORTEX_APP;
  const m = process.execPath.match(/^(.*?\.app)\/Contents\/MacOS\//);
  return m ? m[1] : null;
}

function launchApp() {
  const target = appPath();
  const args = target ? ["-g", "-j", "-a", target] : ["-g", "-j", "-b", BUNDLE_ID];
  // the app must not inherit ELECTRON_RUN_AS_NODE, or Electron starts as plain Node and quits
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  return new Promise((resolve) => execFile("open", args, { env }, () => resolve()));
}

/** Who is asking, shown in mORTEX when a change waits for the user's approval. */
let AGENT = "Terminal";

// node:http rather than fetch: a change can wait for the user's approval longer than the
// five minutes fetch allows before the answer starts
function request(control, command, args) {
  const body = JSON.stringify({ command, args: { _agent: AGENT, ...args } });
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: "127.0.0.1",
        port: control.port,
        path: "/command",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          "X-mORTEX-Token": control.token,
        },
      },
      (res) => {
        let text = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (text += chunk));
        res.on("end", () => {
          try {
            const data = JSON.parse(text);
            if (!data.ok) reject(new Error(data.error ?? `mORTEX answered ${res.statusCode}`));
            else resolve(data.result);
          } catch {
            reject(new Error(`mORTEX answered ${res.statusCode}`));
          }
        });
      },
    );
    req.on("error", (err) => reject(new Error(`fetch failed: ${err.message}`)));
    req.end(body);
  });
}

/** Runs a command, starting mORTEX first if needed and waiting until it can answer. */
async function call(command, args = {}) {
  let control = readControl();
  if (control === null) {
    process.stderr.write("Starting mORTEX in the background…\n");
    await launchApp();
  }
  const deadline = Date.now() + 120_000;
  for (;;) {
    control = control ?? readControl();
    if (control !== null) {
      try {
        return await request(control, command, args);
      } catch (err) {
        const starting = /still starting|ECONNREFUSED|fetch failed/i.test(
          String(err?.message ?? err),
        );
        if (!starting || Date.now() > deadline) throw err;
        control = null;
      }
    } else if (Date.now() > deadline) {
      throw new Error("mORTEX did not start within two minutes.");
    }
    await sleep(1000);
  }
}

// ------------------------------------------------------------------ commands

/** nxm:// link of a collection from a link (nxm or nexusmods.com page) or a slug. */
async function collectionLink(args) {
  const url = typeof args.url === "string" ? args.url.trim() : "";
  if (/^nxm:\/\//i.test(url)) return url;
  if (url) {
    const m = url.match(
      /\/(?:games\/)?([a-z0-9]+)\/collections\/([a-z0-9]+)(?:\/revisions\/(\d+))?/i,
    );
    if (!m) throw new Error(`not a collection link: ${url}`);
    return `nxm://${m[1].toLowerCase()}/collections/${m[2]}/revisions/${args.revision ?? m[3] ?? "latest"}`;
  }
  if (typeof args.slug !== "string" || !args.slug)
    throw new Error("give a collection link (url) or its slug");
  const { url: built } = await call("collection.url", {
    slug: args.slug,
    revision: args.revision,
    game: args.game,
  });
  return built;
}

async function installCollection(args) {
  const link = await collectionLink(args);
  await call("install", { url: link });
  return {
    queued: link,
    next: "mORTEX asks to confirm the collection's options in its window if needed, then downloads and installs every mod. Follow it with mortex_collection_progress.",
  };
}

/** Turns MCP tool names into mORTEX commands and sends them as one change set. */
async function proposeChanges(args) {
  const steps = (Array.isArray(args.steps) ? args.steps : []).map((step) => {
    const tool = TOOLS.find((t) => t.name === step?.tool || t.command === step?.tool);
    if (!tool) throw new Error(`unknown tool in steps: ${step?.tool}`);
    if (tool.readOnly) throw new Error(`${tool.name} only reads: call it directly`);
    if (tool.run)
      throw new Error(`${tool.name} cannot be part of a change set: call it on its own`);
    return { command: tool.command, args: step.arguments ?? {} };
  });
  return call("changes.propose", { reason: args.reason, steps });
}

/** One table for the command line and the MCP tools. */
const TOOLS = [
  {
    name: "mortex_status",
    command: "status",
    cli: ["status"],
    description:
      "Current game, profile, mod and plugin counts, whether a deployment is pending, and what mORTEX is busy with.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_list_games",
    command: "games",
    cli: ["games"],
    description:
      "Games mORTEX found on this Mac, with their install folder and which one is active.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_switch_game",
    command: "game.switch",
    cli: ["game", "<id>"],
    description:
      "Switch to another managed game (its last active profile). Use the ids from mortex_list_games.",
    schema: { id: { type: "string", description: "Game id, e.g. skyrimse" } },
    required: ["id"],
  },
  {
    name: "mortex_list_profiles",
    command: "profiles",
    cli: ["profiles"],
    description: "Profiles of the active game. A profile has its own mod list and load order.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_switch_profile",
    command: "profile.switch",
    cli: ["profile", "<profile>"],
    description: "Activate a profile of the active game, by name or id.",
    schema: { profile: { type: "string", description: "Profile name or id" } },
    required: ["profile"],
  },
  {
    name: "mortex_list_mods",
    command: "mods",
    cli: ["mods"],
    description: "Installed mods of the active game: id, name, version, enabled state, Nexus id.",
    readOnly: true,
    schema: {
      enabled: { type: "boolean", description: "Only enabled mods" },
      search: { type: "string", description: "Only mods whose name contains this text" },
    },
  },
  {
    name: "mortex_set_mod_enabled",
    command: "mod.enable",
    cli: ["enable|disable", "<mod>"],
    description:
      "Enable or disable a mod in the active profile, by id or by a name that matches a single mod. Changes reach the game at the next deployment (set deploy to true to deploy now).",
    schema: {
      mod: { type: "string", description: "Mod id, or a name matching exactly one mod" },
      enabled: { type: "boolean", description: "true to enable, false to disable" },
      deploy: { type: "boolean", description: "Deploy right after (default false)" },
    },
    required: ["mod", "enabled"],
  },
  {
    name: "mortex_deploy",
    command: "deploy",
    cli: ["deploy"],
    description: "Deploy the enabled mods to the game folder and wait until it is done.",
    schema: {},
  },
  {
    name: "mortex_list_plugins",
    command: "plugins",
    cli: ["plugins"],
    description:
      "Plugins (.esp/.esm/.esl) of the active game in load order, with their enabled state.",
    readOnly: true,
    schema: {
      enabled: { type: "boolean", description: "Only enabled plugins" },
      search: { type: "string", description: "Only plugins whose name contains this text" },
    },
  },
  {
    name: "mortex_set_plugin_enabled",
    command: "plugin.enable",
    cli: ["plugin", "enable|disable", "<plugin>"],
    description: "Enable or disable a plugin by file name. Base game plugins are always active.",
    schema: {
      plugin: { type: "string", description: "Plugin file name, e.g. SkyUI_SE.esp" },
      enabled: { type: "boolean", description: "true to enable, false to disable" },
    },
    required: ["plugin", "enabled"],
  },
  {
    name: "mortex_sort_plugins",
    command: "plugins.sort",
    cli: ["sort"],
    description: "Sort the load order with LOOT and wait until it is done.",
    schema: {},
  },
  {
    name: "mortex_install",
    command: "install",
    cli: ["install", "<file|url>"],
    description:
      "Install a mod from a local archive (path), or download and install from an nxm:// or https:// link (url; also works for collection links). An archive install waits for the result; a link is queued and mORTEX downloads it.",
    schema: {
      path: { type: "string", description: "Absolute path of a .zip/.7z/.rar archive" },
      url: {
        type: "string",
        description: "nxm:// or https:// link (Mod Manager Download, collection)",
      },
      enable: {
        type: "boolean",
        description: "Enable the installed mod (archive only, default true)",
      },
      deploy: {
        type: "boolean",
        description: "Deploy after installing (archive only, default false)",
      },
    },
  },
  {
    name: "mortex_list_collections",
    command: "collections",
    cli: ["collections"],
    description:
      "Installed collections of the active game: slug, revision, how many required mods are still missing, which one is installing.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_install_collection",
    run: installCollection,
    cli: ["collection", "install", "<link|slug>"],
    description:
      "Install a Nexus Mods collection: give its link (nxm:// or a nexusmods.com collection page) or its slug (e.g. mnvd02) with an optional revision number (latest by default). Needs a Nexus Mods account signed in to mORTEX. Returns at once; installing takes from minutes to hours, follow it with mortex_collection_progress.",
    schema: {
      url: {
        type: "string",
        description: "nxm:// link or https://…nexusmods.com/…/collections/<slug> page",
      },
      slug: { type: "string", description: "Collection slug, e.g. mnvd02" },
      revision: {
        type: ["integer", "string"],
        description: "Revision number, or latest (default)",
      },
      game: {
        type: "string",
        description: "Nexus Mods game domain, e.g. skyrimspecialedition (default: active game)",
      },
    },
  },
  {
    name: "mortex_collection_progress",
    command: "collection.progress",
    cli: ["collection", "progress"],
    description:
      "Progress of the collection being installed (downloaded, installed, failed, skipped, pending), or the result of the last one.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_pause_collection",
    command: "collection.pause",
    cli: ["collection", "pause", "<collection>"],
    description: "Pause the installation of a collection (by name, slug or id). Resume it later.",
    schema: { collection: { type: "string", description: "Collection name, slug or id" } },
    required: ["collection"],
  },
  {
    name: "mortex_resume_collection",
    command: "collection.resume",
    cli: ["collection", "resume", "<collection>"],
    description:
      "Resume or finish installing a collection (by name, slug or id): installs the mods still missing.",
    schema: { collection: { type: "string", description: "Collection name, slug or id" } },
    required: ["collection"],
  },
  {
    name: "mortex_list_mod_conflicts",
    command: "mods.conflicts",
    description:
      "File conflicts between mods (two mods ship the same file): which pair, how many files, the app's suggestion and whether an order rule already settles it.",
    readOnly: true,
    schema: {
      unresolved: { type: "boolean", description: "Only conflicts without an order rule" },
    },
  },
  {
    name: "mortex_set_mod_order",
    command: "mod.order",
    description:
      "Settle a file conflict: load a mod before or after another (its files win when it loads after). rule none removes the order rule. Deploy to apply.",
    schema: {
      mod: { type: "string", description: "Mod name or id" },
      other: { type: "string", description: "The other mod" },
      rule: { type: "string", enum: ["before", "after", "none"] },
      deploy: { type: "boolean", description: "Deploy right after (default false)" },
    },
    required: ["mod", "other", "rule"],
  },
  {
    name: "mortex_apply_suggested_mod_order",
    command: "mods.conflicts.suggested",
    description:
      "Settle every open file conflict that has a suggestion, as the app suggests. Lists the ones left without a suggestion.",
    schema: { deploy: { type: "boolean", description: "Deploy right after (default false)" } },
  },
  {
    name: "mortex_list_updates",
    command: "mods.updates",
    description:
      "Mods with an update on Nexus Mods. check: true asks Nexus Mods first (needs a signed-in account).",
    readOnly: true,
    schema: {
      check: { type: "boolean", description: "Check Nexus Mods now (default false: last known)" },
    },
  },
  {
    name: "mortex_update_mod",
    command: "mod.update",
    description: "Download and install the newest file of a mod that has an update.",
    schema: { mod: { type: "string", description: "Mod name or id" } },
    required: ["mod"],
  },
  {
    name: "mortex_uninstall_mod",
    command: "mod.remove",
    description: "Uninstall a mod (its files are removed). Needs confirm: true.",
    destructive: true,
    schema: {
      mod: { type: "string", description: "Mod name or id" },
      confirm: { type: "boolean" },
    },
    required: ["mod", "confirm"],
  },
  {
    name: "mortex_list_downloads",
    command: "downloads",
    description:
      "Downloaded and downloading archives: id, name, state, progress, whether installed.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_install_download",
    command: "download.install",
    description: "Install an archive that is already downloaded (id from mortex_list_downloads).",
    schema: { id: { type: "string", description: "Download id" } },
    required: ["id"],
  },
  {
    name: "mortex_list_tools",
    command: "tools",
    description: "Tools set up for the active game (SKSE, xEdit, BodySlide…), with their path.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_run_tool",
    command: "tool.run",
    description: "Start a tool of the active game (id from mortex_list_tools).",
    schema: { tool: { type: "string", description: "Tool id" } },
    required: ["tool"],
  },
  {
    name: "mortex_create_profile",
    command: "profile.create",
    description: "Create a profile for the active game, empty or as a copy of another profile.",
    schema: {
      name: { type: "string", description: "Name of the new profile" },
      copyFrom: {
        type: "string",
        description: "Profile to copy (name or id); omit for an empty one",
      },
    },
    required: ["name"],
  },
  {
    name: "mortex_rename_profile",
    command: "profile.rename",
    description: "Rename a profile.",
    schema: { profile: { type: "string" }, name: { type: "string", description: "New name" } },
    required: ["profile", "name"],
  },
  {
    name: "mortex_delete_profile",
    command: "profile.delete",
    description:
      "Delete a profile (its mod list and load order; the mods stay installed). Needs confirm: true.",
    destructive: true,
    schema: { profile: { type: "string" }, confirm: { type: "boolean" } },
    required: ["profile", "confirm"],
  },
  {
    name: "mortex_get_settings",
    command: "settings",
    description:
      "Automation settings an agent can change (auto deploy, auto install, LOOT auto sort…).",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_set_setting",
    command: "setting.set",
    description: "Turn an automation setting on or off (keys from mortex_get_settings).",
    schema: { key: { type: "string" }, value: { type: "boolean" } },
    required: ["key", "value"],
  },
  {
    name: "mortex_restore_snapshot",
    command: "snapshot.restore",
    description:
      "Restore a Time Machine point: the mod list goes back to that point (a new point is taken first, so it can be undone). Needs confirm: true.",
    destructive: true,
    schema: {
      id: { type: "string", description: "Point id from mortex_list_snapshots" },
      confirm: { type: "boolean" },
    },
    required: ["id", "confirm"],
  },
  {
    name: "mortex_find_file",
    command: "files.find",
    description:
      "Find a file the game sees (loose or inside a loaded BSA) by name or part of its path, e.g. a file named in a crash log: which mod provides it, loose or in which archive, and the sources it overrides.",
    readOnly: true,
    schema: {
      query: { type: "string", description: "File name or part of a path, e.g. skeleton.nif" },
      limit: { type: "integer", description: "How many results (default 20)" },
    },
    required: ["query"],
  },
  {
    name: "mortex_check_files",
    command: "files.check",
    description:
      "Damaged files in the enabled mods, read from their header: truncated or unreadable DDS, meshes from the old Skyrim (LE NIF, Bethesda version 83), unreadable NIF (they crash the game), and textures to keep an eye on (sides not multiples of 4, no mipmaps). Each with its mod. Nothing is changed.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_texture_weight",
    command: "textures.weight",
    description:
      "Video memory taken by the textures the game loads from the enabled mods (from the DDS headers, mipmaps included): total, the Mac's memory, and per mod the count, 4K or more, bytes and heaviest textures. Read only.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_disk_usage",
    command: "disk.usage",
    description:
      "Disk space taken by the game's mods and downloads (allocated blocks, hard links counted once): enabled and disabled mods, downloads no installed mod comes from, old versions replaced by a newer installed one, the biggest mods, free space. Read only.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_create_report",
    command: "report.create",
    description:
      "Create a problem report zip in Downloads (load order, mod list, SKSE logs including those lost in My Games/Skyrim.INI, latest crashes, bottle state; INI files with ini: true). Personal paths are masked. Nothing is sent anywhere.",
    schema: { ini: { type: "boolean", description: "Also include the game INI files" } },
  },
  {
    name: "mortex_list_game_versions",
    command: "versions",
    description:
      "Skyrim SE versions kept by mORTEX (copies of SkyrimSE.exe and the game's own files, APFS clones): the version in place, each kept copy, its SKSE and how many SKSE DLLs would load with it, and the Steam update setting.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_restore_game_version",
    command: "versions.restore",
    description:
      "Put a kept Skyrim version back (only the files that differ; the version in place is kept first, so it can be undone). steamLaunchOnly also switches Steam to update at launch only, closing Steam in the bottle. Needs confirm: true.",
    destructive: true,
    schema: {
      id: { type: "string", description: "Version id from mortex_list_game_versions" },
      steamLaunchOnly: { type: "boolean" },
      confirm: { type: "boolean" },
    },
    required: ["id", "confirm"],
  },
  {
    name: "mortex_list_crashes",
    command: "crashes",
    description:
      "Game crashes read by sKYCRASH (Crash Logger logs): time, verdict, suspects and the mods that ship them.",
    readOnly: true,
    schema: { limit: { type: "integer", description: "How many, newest first (default 10)" } },
  },
  {
    name: "mortex_list_saves",
    command: "saves",
    description:
      "Skyrim SE savegames read by mORTEX (never written): state (ready, missing plugins, orphan scripts), plugins missing and the mod that ships them, scripts without their .pex and the mod they came from, SKSE co-saves left alone.",
    readOnly: true,
    schema: { limit: { type: "integer", description: "How many, newest first (default 20)" } },
  },
  {
    name: "mortex_mod_used_by_saves",
    command: "saves.mod",
    description:
      "Whether the current game (character of the newest savegame) depends on a mod: its plugins in those savegames, or instances of its scripts. Check before disabling or uninstalling a mod.",
    readOnly: true,
    schema: { mod: { type: "string", description: "Mod id or name, as in mortex_list_mods" } },
    required: ["mod"],
  },
  {
    name: "mortex_bottle_health",
    command: "bottle",
    description:
      "Health of the CrossOver bottle that holds the game: CrossOver version, DXMT, file system, free space, required DLLs.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_move_plugin",
    command: "plugin.move",
    description:
      "Change a plugin's place in the load order: before or after another plugin, or at a position. LOOT may sort again at the next deployment if auto sort is on.",
    schema: {
      plugin: { type: "string" },
      before: { type: "string", description: "Place it just before this plugin" },
      after: { type: "string", description: "Place it just after this plugin" },
      position: {
        type: "integer",
        description: "Place among the movable plugins (0 = first after the base game)",
      },
    },
    required: ["plugin"],
  },
  {
    name: "mortex_set_plugin_light",
    command: "plugin.light",
    description:
      "Turn an .esp into a light plugin (ESL flag, frees one of the 254 regular slots) or back. Refused when LOOT says it cannot be light.",
    schema: { plugin: { type: "string" }, light: { type: "boolean" }, force: { type: "boolean" } },
    required: ["plugin", "light"],
  },
  {
    name: "mortex_check_plugin_cleaning",
    command: "plugin.clean.check",
    description:
      "What cleaning a plugin would remove (identical-to-master records, deleted references, deleted navmeshes), without writing anything. Only works for Skyrim SE and VR: other games are refused.",
    readOnly: true,
    schema: { plugin: { type: "string", description: "Plugin file name, e.g. Dawnguard.esm" } },
    required: ["plugin"],
  },
  {
    name: "mortex_clean_plugin",
    command: "plugin.clean",
    description:
      "Clean a plugin: remove identical-to-master records and undelete deleted references. The original is kept; pass the returned backupId to mortex_undo_plugin_cleaning to put it back.",
    schema: { plugin: { type: "string", description: "Plugin file name" } },
    required: ["plugin"],
  },
  {
    name: "mortex_undo_plugin_cleaning",
    command: "plugin.clean.undo",
    description:
      "Put a cleaned plugin back as it was, from the backupId mortex_clean_plugin returned.",
    schema: { backupId: { type: "string" } },
    required: ["backupId"],
  },
  {
    name: "mortex_list_plugin_problems",
    command: "plugins.problems",
    description:
      "Plugin problems the conflict assistant can solve: missing masters, incompatible plugins, LOOT errors, plugins to clean. Each has an id, an explanation, its choices and the suggested choice. Texts marked with a source come from the LOOT masterlist: quote the source with them.",
    readOnly: true,
    schema: {
      kind: {
        type: "string",
        enum: ["master", "incompatible", "error", "clean"],
        description: "Only this kind",
      },
    },
  },
  {
    name: "mortex_fix_plugin_problem",
    command: "plugins.problem.fix",
    description:
      "Apply one choice of the conflict assistant to a problem from mortex_list_plugin_problems (e.g. enable the mod that provides a missing master, disable one of two incompatible plugins, clean). Returns an undoId when something changed.",
    schema: {
      problem: { type: "string", description: "Problem id from mortex_list_plugin_problems" },
      choice: {
        type: "string",
        description: "Choice key, e.g. enable, mod, disable, self, other, clean, leave",
      },
    },
    required: ["problem", "choice"],
  },
  {
    name: "mortex_fix_all_plugin_problems",
    command: "plugins.problems.fix_all",
    description:
      "Apply the suggested choice to every plugin problem (or only one kind) and report what is left. Each change gets an undoId.",
    schema: { kind: { type: "string", enum: ["master", "incompatible", "error", "clean"] } },
  },
  {
    name: "mortex_undo_plugin_fix",
    command: "plugins.problem.undo",
    description:
      "Undo a choice applied by the conflict assistant, from its undoId (kept until mORTEX quits).",
    schema: { undoId: { type: "string" } },
    required: ["undoId"],
  },
  {
    name: "mortex_check_skse_plugins",
    command: "skse.check",
    description:
      "Read every DLL in Data/SKSE/Plugins as SKSE does when the game starts (Skyrim SE/AE): which ones will not load with the installed game and SKSE versions, why, and which mod provides them. all: true lists every plugin.",
    readOnly: true,
    schema: {
      all: {
        type: "boolean",
        description: "List every SKSE plugin, not only those that will not load",
      },
    },
  },
  {
    name: "mortex_propose_changes",
    command: "changes.propose",
    run: proposeChanges,
    description:
      'Group several changes under one approval, with your reason. mORTEX shows the list in its window and waits for the user to press Apply (when the approval setting is on, which is the default); a Time Machine restore point is taken just before, and the user can undo everything in one click. Each step is a mORTEX tool and its arguments, e.g. {tool: "mortex_set_plugin_enabled", arguments: {plugin: "X.esp", enabled: false}}. Steps run in order and stop at the first error.',
    schema: {
      reason: {
        type: "string",
        description:
          "Why you propose these changes, in one or two sentences, in the user's language",
      },
      steps: {
        type: "array",
        items: {
          type: "object",
          properties: { tool: { type: "string" }, arguments: { type: "object" } },
          required: ["tool"],
        },
      },
    },
    required: ["reason", "steps"],
  },
  {
    name: "mortex_list_dialogs",
    command: "dialogs",
    description:
      "Questions mORTEX is waiting on (confirmations, choices). Each one blocks its task until answered with mortex_answer_dialog.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_answer_dialog",
    command: "dialog.answer",
    description:
      "Answer an open dialog by clicking one of its buttons; values sets its checkboxes, choices or text fields by id.",
    schema: {
      id: { type: "string", description: "Dialog id (default: the first open one)" },
      action: { type: "string", description: "Button label, as listed" },
      values: { type: "object", description: "Field id → value" },
    },
    required: ["action"],
  },
  {
    name: "mortex_list_notifications",
    command: "notifications",
    description: "Current notifications, with the buttons they offer.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_notification_action",
    command: "notification.action",
    description: "Click a button of a notification (by its title or index).",
    schema: { id: { type: "string" }, action: { type: "string" } },
    required: ["id", "action"],
  },
  {
    name: "mortex_dismiss_notification",
    command: "notification.dismiss",
    description: "Dismiss a notification.",
    schema: { id: { type: "string" } },
    required: ["id"],
  },
  {
    name: "mortex_fomod_state",
    command: "fomod",
    description:
      "The FOMOD installer on screen, if any: mod, step, groups and options with what is selected.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_fomod_select",
    command: "fomod.select",
    description:
      "Select options in a group of the current FOMOD step (ids or names); the list replaces the group's selection.",
    schema: {
      group: { type: ["integer", "string"], description: "Group id or name" },
      options: {
        type: "array",
        items: { type: ["integer", "string"] },
        description: "Option ids or names",
      },
    },
    required: ["group", "options"],
  },
  {
    name: "mortex_fomod_next",
    command: "fomod.next",
    description: "Go to the next FOMOD step, or finish the installation on the last one.",
    schema: {},
  },
  {
    name: "mortex_fomod_back",
    command: "fomod.back",
    description: "Go back one FOMOD step.",
    schema: {},
  },
  {
    name: "mortex_fomod_cancel",
    command: "fomod.cancel",
    description: "Cancel the FOMOD installation.",
    schema: {},
  },
  {
    name: "mortex_screenshot",
    command: "window.screenshot",
    image: true,
    description: "Picture of the mORTEX window, to check what is on screen.",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_read_log",
    command: "log.tail",
    description:
      "Last lines of the mORTEX log, filtered by level (INFO, WARN, ERRO, DEBG) or text.",
    readOnly: true,
    schema: {
      lines: { type: "integer", description: "How many lines (default 100)" },
      level: { type: "string" },
      search: { type: "string" },
    },
  },
  {
    name: "mortex_get_state",
    command: "state.get",
    description:
      "Read any part of mORTEX's state by dotted path (e.g. persistent.mods.skyrimse, settings.automation). Secrets are hidden. For questions no other tool answers.",
    readOnly: true,
    schema: { path: { type: "string", description: "Dotted path; empty for the top level" } },
  },
  {
    name: "mortex_show_window",
    command: "window.show",
    description: "Bring the mORTEX window up (only when a person needs to see it).",
    schema: {},
  },
  {
    name: "mortex_play",
    command: "play",
    cli: ["play"],
    description:
      "Start the game with its main launcher (SKSE when set up), as the Play button does.",
    schema: {},
  },
  {
    name: "mortex_list_snapshots",
    command: "snapshots",
    cli: ["snapshots"],
    description:
      "Time Machine restore points of the active game (taken before deployments or by hand).",
    readOnly: true,
    schema: {},
  },
  {
    name: "mortex_create_snapshot",
    command: "snapshot.create",
    cli: ["snapshot"],
    description:
      "Take a Time Machine restore point of the mod setup now (APFS clones, little disk space).",
    schema: {},
  },
  {
    name: "mortex_open_page",
    command: "page.open",
    cli: ["open", "<page>"],
    description:
      "Show a page in the mORTEX window, e.g. Mods, gamebryo-plugins, Downloads, Dashboard.",
    schema: { page: { type: "string", description: "Page id" } },
    required: ["page"],
  },
];

// ------------------------------------------------------------------ command line

const HELP = `mORTEX ${VERSION}: drive mORTEX from the terminal.

Usage: mortex <command> [arguments] [--json]

  status                          game, profile, mods, plugins, pending deployment
  games | game <id>               list games, switch game
  profiles | profile <name>       list profiles, switch profile
  mods [--enabled] [--search X]   list mods
  enable <mod> | disable <mod>    toggle a mod (add --deploy to deploy now)
  deploy                          deploy the enabled mods
  plugins [--enabled] [--search X]
  plugin enable|disable <file>    toggle a plugin
  sort                            sort the load order with LOOT
  install <archive|nxm://…|https://…> [--no-enable] [--deploy]
  play                            start the game
  snapshots | snapshot            list restore points, take one
  collections                     installed collections and what is missing
  collection install <link|slug> [--revision N]
  collection progress | pause <name> | resume <name>
  conflicts [--unresolved]        file conflicts between mods
  order <mod> before|after|none <other>   settle a conflict (--deploy)
  suggested                       settle every conflict the app has a suggestion for
  clean <plugin> [--check]        clean a plugin (ITM, UDR), --check only counts
  clean --undo <backupId>         put a cleaned plugin back
  problems [--kind K]             plugin problems the conflict assistant can solve
  skse [--all]                    SKSE plugins that will not load, and why
  fix <problem id> <choice>       apply a choice (--all: every suggested choice)
  fix --undo <undoId>             undo a choice
  updates [--check] | update <mod> | uninstall <mod> --yes
  downloads | tools | run <tool>
  profile create <name> [--copy P] | profile delete <name> --yes
  plugin move <file> --before X|--after X|--position N
  plugin light|regular <file>     ESL flag of an .esp
  settings | set <key> on|off
  restore <point id> --yes        Time Machine
  crashes [--limit N] | bottle    sKYCRASH reports, CrossOver bottle health
  saves [--limit N] | saves <mod>   savegames read (state, orphan scripts), whether the game needs a mod
  versions | versions restore <id> --yes [--steam-launch-only]   kept game versions
  file <name or path> [--limit N]   which mod provides a file the game sees
  files check                     damaged .dds and .nif files in the enabled mods
  textures                        video memory taken by the mods' textures
  report [--ini]                  problem report zip in Downloads (paths masked)
  disk                            disk space: disabled mods, orphan and old downloads
  dialogs | answer <button> [--id X] | notifications
  fomod | fomod select <group> <option…> | fomod next|back|cancel
  screenshot [file.png] | log [--lines N] [--level WARN] [--search X]
  call <tool> key=value…          any MCP tool (see: mortex tools-list)
  open <page>                     show a page in the window
  mcp                             run the MCP server (stdio) for AI agents

--json prints the raw answer. mORTEX starts in the background if it is not running.
MCP setup: {"command": "${process.argv[1] ?? "mortex"}", "args": ["mcp"]}`;

function parseFlags(argv) {
  const flags = {};
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") flags.json = true;
    else if (a === "--enabled") flags.enabled = true;
    else if (a === "--deploy") flags.deploy = true;
    else if (a === "--no-enable") flags.enable = false;
    else if (a === "--search") flags.search = argv[++i];
    else if (a === "--revision") flags.revision = argv[++i];
    else if (a === "--yes" || a === "-y") flags.confirm = true;
    else if (a === "--check") flags.check = true;
    else if (a === "--steam-launch-only") flags.steamLaunchOnly = true;
    else if (a === "--ini") flags.ini = true;
    else if (a === "--unresolved") flags.unresolved = true;
    else if (a === "--force") flags.force = true;
    else if (a === "--id") flags.id = argv[++i];
    else if (a === "--copy") flags.copyFrom = argv[++i];
    else if (a === "--before") flags.before = argv[++i];
    else if (a === "--after") flags.after = argv[++i];
    else if (a === "--position") flags.position = Number(argv[++i]);
    else if (a === "--lines") flags.lines = Number(argv[++i]);
    else if (a === "--level") flags.level = argv[++i];
    else if (a === "--limit") flags.limit = Number(argv[++i]);
    else if (a === "--undo") flags.undo = argv[++i];
    else if (a === "--all") flags.all = true;
    else if (a === "--kind") flags.kind = argv[++i];
    else rest.push(a);
  }
  return { flags, rest };
}

function cliToCommand(rest, flags) {
  const [verb, ...more] = rest;
  const arg = more.join(" ");
  switch (verb) {
    case "status":
    case "games":
    case "profiles":
    case "deploy":
    case "play":
    case "snapshots":
      return [verb, {}];
    case "game":
      // sans identifiant : le jeu actif, et non une demande de changement de jeu vide
      return arg ? ["game.switch", { id: arg }] : ["status", {}];
    case "profile": {
      const [action, ...rest2] = more;
      const target = rest2.join(" ");
      if (action === "create")
        return ["profile.create", { name: target, copyFrom: flags.copyFrom }];
      if (action === "delete")
        return ["profile.delete", { profile: target, confirm: flags.confirm }];
      if (action === "rename") {
        if (!flags.id) throw new Error("usage: mortex profile rename <new name> --id <profile>");
        return ["profile.rename", { profile: flags.id, name: target }];
      }
      return ["profile.switch", { profile: arg }];
    }
    case "call": {
      const [name, ...pairs] = more;
      const tool = TOOLS.find(
        (t) => t.name === name || t.name === `mortex_${name}` || t.command === name,
      );
      if (!tool) throw new Error(`no tool "${name}". Try: mortex tools-list`);
      const callArgs = {};
      for (const pair of pairs) {
        const eq = pair.indexOf("=");
        if (eq < 0) throw new Error(`arguments are key=value, got "${pair}"`);
        const raw = pair.slice(eq + 1);
        let value = raw;
        try {
          value = JSON.parse(raw);
        } catch {
          // plain text
        }
        callArgs[pair.slice(0, eq)] = value;
      }
      return [tool.run ?? tool.command, callArgs];
    }
    case "tools-list":
      return [
        () => Promise.resolve(TOOLS.map((t) => `${t.name}  ${t.description.split(". ")[0]}`)),
        {},
      ];
    case "conflicts":
      return ["mods.conflicts", { unresolved: flags.unresolved }];
    case "order": {
      const m = arg.match(/^(.+?)\s+(before|after|none)\s+(.+)$/i);
      if (!m) throw new Error("usage: mortex order <mod> before|after|none <other mod>");
      return [
        "mod.order",
        { mod: m[1], rule: m[2].toLowerCase(), other: m[3], deploy: flags.deploy },
      ];
    }
    case "suggested":
      return ["mods.conflicts.suggested", { deploy: flags.deploy }];
    case "clean": {
      if (flags.undo) return ["plugin.clean.undo", { backupId: flags.undo }];
      if (!arg)
        throw new Error("usage: mortex clean <plugin> [--check] | mortex clean --undo <backupId>");
      return [flags.check ? "plugin.clean.check" : "plugin.clean", { plugin: arg }];
    }
    case "problems":
      return ["plugins.problems", { kind: flags.kind }];
    case "skse":
      return ["skse.check", { all: flags.all }];
    case "fix": {
      if (flags.undo) return ["plugins.problem.undo", { undoId: flags.undo }];
      if (flags.all) return ["plugins.problems.fix_all", { kind: flags.kind }];
      const [problem, choice] = more;
      if (!problem || !choice)
        throw new Error(
          "usage: mortex fix <problem id> <choice> | --all [--kind K] | --undo <undoId>",
        );
      return ["plugins.problem.fix", { problem, choice }];
    }
    case "updates":
      return ["mods.updates", { check: flags.check }];
    case "update":
      return ["mod.update", { mod: arg }];
    case "uninstall":
      return ["mod.remove", { mod: arg, confirm: flags.confirm }];
    case "downloads":
      return ["downloads", {}];
    case "tools":
      return ["tools", {}];
    case "run":
      return ["tool.run", { tool: arg }];
    case "settings":
      return ["settings", {}];
    case "set": {
      const [key, value] = more;
      return ["setting.set", { key, value: /^(on|true|yes|1)$/i.test(value ?? "") }];
    }
    case "crashes":
      return ["crashes", { limit: flags.limit }];
    case "saves":
      return arg !== "" ? ["saves.mod", { mod: arg }] : ["saves", { limit: flags.limit }];
    case "file":
      return ["files.find", { query: arg, limit: flags.limit }];
    case "files":
      return ["files.check", {}];
    case "textures":
      return ["textures.weight", {}];
    case "disk":
      return ["disk.usage", {}];
    case "report":
      return ["report.create", { ini: flags.ini === true }];
    case "versions":
      return arg.startsWith("restore")
        ? [
            "versions.restore",
            {
              id: arg.replace(/^restore\s*/, ""),
              confirm: flags.confirm,
              steamLaunchOnly: flags.steamLaunchOnly === true,
            },
          ]
        : ["versions", {}];
    case "bottle":
      return ["bottle", {}];
    case "restore":
      return ["snapshot.restore", { id: arg, confirm: flags.confirm }];
    case "screenshot":
      return ["window.screenshot", arg ? { path: path.resolve(arg) } : {}];
    case "log":
      return ["log.tail", { lines: flags.lines, level: flags.level, search: flags.search }];
    case "dialogs":
      return ["dialogs", {}];
    case "answer":
      return ["dialog.answer", { action: arg, id: flags.id }];
    case "notifications":
      return ["notifications", {}];
    case "fomod": {
      const [action, group, ...options] = more;
      if (!action) return ["fomod", {}];
      if (action === "select") return ["fomod.select", { group, options }];
      if (["next", "back", "cancel"].includes(action)) return [`fomod.${action}`, {}];
      throw new Error("usage: mortex fomod [select <group> <option…> | next | back | cancel]");
    }
    case "mods":
      return ["mods", { enabled: flags.enabled, search: flags.search }];
    case "enable":
    case "disable":
      return ["mod.enable", { mod: arg, enabled: verb === "enable", deploy: flags.deploy }];
    case "plugins":
      return ["plugins", { enabled: flags.enabled, search: flags.search }];
    case "plugin": {
      const [action, ...name] = more;
      if (action === "move") {
        return [
          "plugin.move",
          {
            plugin: name.join(" "),
            before: flags.before,
            after: flags.after,
            position: flags.position,
          },
        ];
      }
      if (action === "light" || action === "regular") {
        return [
          "plugin.light",
          { plugin: name.join(" "), light: action === "light", force: flags.force },
        ];
      }
      if (action !== "enable" && action !== "disable")
        throw new Error("usage: mortex plugin enable|disable <file>");
      return ["plugin.enable", { plugin: name.join(" "), enabled: action === "enable" }];
    }
    case "sort":
      return ["plugins.sort", {}];
    case "install": {
      if (!arg) throw new Error("usage: mortex install <archive|link>");
      if (/^(nxm|https?):\/\//i.test(arg)) return ["install", { url: arg }];
      return ["install", { path: path.resolve(arg), enable: flags.enable, deploy: flags.deploy }];
    }
    case "snapshot":
      return ["snapshot.create", {}];
    case "collections":
      return ["collections", {}];
    case "collection": {
      const [action, ...rest2] = more;
      const target = rest2.join(" ");
      if (action === "progress") return ["collection.progress", {}];
      if (action === "pause" || action === "resume")
        return [`collection.${action}`, { collection: target }];
      if (action === "install") {
        if (!target) throw new Error("usage: mortex collection install <link|slug> [--revision N]");
        const key = /:\/\//.test(target) ? "url" : "slug";
        return [installCollection, { [key]: target, revision: flags.revision }];
      }
      throw new Error("usage: mortex collection install|progress|pause|resume …");
    }
    case "open":
      return ["page.open", { page: arg }];
    default:
      throw new Error(`unknown command "${verb}". Try: mortex help`);
  }
}

function printHuman(command, result) {
  const out = (s) => process.stdout.write(`${s}\n`);
  if (Array.isArray(result)) {
    if (result.length === 0) return out("(none)");
    for (const item of result) {
      if (command === "mods") {
        out(
          `${item.enabled ? "●" : "○"} ${item.name}${item.version ? `  ${item.version}` : ""}  [${item.id}]`,
        );
      } else if (command === "plugins") {
        out(`${String(item.position).padStart(4)}  ${item.enabled ? "●" : "○"} ${item.name}`);
      } else if (command === "games" || command === "profiles") {
        out(`${item.active ? "▶" : " "} ${item.name}  [${item.id}]`);
      } else if (typeof item === "string") {
        out(item);
      } else if (command === "collections") {
        out(
          `${item.installing ? "⟳" : item.missingMods === 0 ? "●" : "◐"} ${item.name}  rev ${item.revision ?? "?"}  ${item.requiredMods - item.missingMods}/${item.requiredMods} mods  [${item.slug ?? item.id}]`,
        );
      } else if (command === "plugins.problems") {
        out(`${item.plugin}  ${item.label}  [${item.id}]`);
        out(`    ${item.text}`);
        out(
          `    choices: ${item.choices.map((c) => (c.key === item.defaultChoice ? `${c.key} (suggested)` : c.key)).join(", ")}`,
        );
        if (item.source) out(`    source: ${item.source}`);
      } else if (command === "snapshots") {
        out(`${item.created}  ${item.reason.padEnd(7)} ${item.mods} mods  [${item.id}]`);
      } else {
        out(JSON.stringify(item));
      }
    }
    return undefined;
  }
  if (command === "collection.progress") {
    const p = result.active ? result : result.last;
    if (!p) return out("No collection has been installed in this session.");
    out(`${result.active ? "Installing" : "Last install"}: ${p.name}`);
    out(
      `Installed ${p.installed} of ${p.requiredTotal} required · downloaded ${p.downloaded} · failed ${p.failed} · skipped ${p.skipped}${p.stalled ? " · stalled" : ""}`,
    );
    return undefined;
  }
  if (command === "plugin.clean" || command === "plugin.clean.check") {
    const verb =
      command === "plugin.clean"
        ? result.cleaned
          ? "Cleaned"
          : "Nothing to clean in"
        : "Would clean";
    out(
      `${verb} ${result.plugin}: ${result.itm} identical-to-master records, ${result.udr} deleted references, ${result.navmeshDeleted} deleted navmeshes (left alone)`,
    );
    if (result.backupId) out(`Undo: mortex clean --undo ${result.backupId}`);
    return undefined;
  }
  if (command === "skse.check") {
    out(
      `Skyrim ${result.game ?? "?"} · SKSE ${result.skse ?? "not found"} · Address Library ${result.addressLibrary ? "present" : "missing"}`,
    );
    out(
      result.notLoading === 0
        ? `All ${result.plugins} SKSE plugins will load.`
        : `${result.notLoading} of ${result.plugins} SKSE plugins will not load:`,
    );
    for (const p of result.list) {
      const detail =
        p.reason === "versionList"
          ? ` (written for ${p.supports?.join(", ")})`
          : p.reason === "newerSkse"
            ? ` (needs SKSE ${p.needs})`
            : "";
      out(
        `${p.loads ? "●" : "✕"} ${p.file}${p.loads ? "" : `  ${p.reason}${detail}`}${p.mod ? `  [${p.mod}]` : ""}`,
      );
    }
    return undefined;
  }
  if (command === "status") {
    out(`${result.game.name} (${result.game.id}), profile ${result.profile.name}`);
    out(`Mods: ${result.mods.enabled} enabled of ${result.mods.installed}`);
    out(`Plugins: ${result.plugins.enabled} enabled of ${result.plugins.total}`);
    out(`Deployment: ${result.deploymentNeeded ? "pending" : "up to date"}`);
    return undefined;
  }
  return out(typeof result === "object" ? JSON.stringify(result, null, 2) : String(result));
}

async function runCli(argv) {
  const { flags, rest } = parseFlags(argv);
  if (rest.length === 0 || rest[0] === "help" || rest[0] === "--help" || rest[0] === "-h") {
    process.stdout.write(`${HELP}\n`);
    return;
  }
  if (rest[0] === "version" || rest[0] === "--version") {
    process.stdout.write(`${VERSION}\n`);
    return;
  }
  const [command, args] = cliToCommand(rest, flags);
  const result = typeof command === "function" ? await command(args) : await call(command, args);
  if (flags.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  else printHuman(command, result);
}

// ------------------------------------------------------------------ MCP (stdio, JSON-RPC 2.0)

function toolList() {
  return TOOLS.map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: {
      type: "object",
      properties: tool.schema,
      ...(tool.required ? { required: tool.required } : {}),
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: tool.readOnly === true,
      destructiveHint: tool.destructive === true,
      openWorldHint: false,
    },
  }));
}

async function runMcp() {
  const send = (msg) => process.stdout.write(`${JSON.stringify(msg)}\n`);
  const rl = readline.createInterface({ input: process.stdin });
  rl.on("line", async (line) => {
    if (!line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
      return;
    }
    const { id, method, params } = msg;
    const reply = (result) => id !== undefined && send({ jsonrpc: "2.0", id, result });
    const fail = (code, message) =>
      id !== undefined && send({ jsonrpc: "2.0", id, error: { code, message } });
    try {
      switch (method) {
        case "initialize":
          AGENT = String(params?.clientInfo?.title || params?.clientInfo?.name || "Agent");
          return reply({
            protocolVersion: params?.protocolVersion ?? "2025-06-18",
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: "mortex", title: "mORTEX", version: VERSION },
            instructions:
              "mORTEX is a mod manager for Bethesda games on macOS (CrossOver). These tools drive the running app: list and toggle mods and plugins, install archives or Nexus links, deploy, sort with LOOT, take Time Machine restore points and start the game. mORTEX starts in the background if needed. Reading is free. Changes wait for the user's approval in the mORTEX window when that setting is on (the default): group related changes with mortex_propose_changes and give your reason, so the user approves them once; a refused change returns an error and nothing is changed.",
          });
        case "notifications/initialized":
        case "notifications/cancelled":
          return undefined;
        case "ping":
          return reply({});
        case "tools/list":
          return reply({ tools: toolList() });
        case "resources/list":
          return reply({ resources: [] });
        case "prompts/list":
          return reply({ prompts: [] });
        case "tools/call": {
          const tool = TOOLS.find((t) => t.name === params?.name);
          if (!tool) return fail(-32602, `Unknown tool: ${params?.name}`);
          try {
            const args = params?.arguments ?? {};
            const result = tool.run ? await tool.run(args) : await call(tool.command, args);
            if (tool.image && result?.path) {
              const data = fs.readFileSync(result.path).toString("base64");
              return reply({
                content: [
                  { type: "image", data, mimeType: "image/png" },
                  { type: "text", text: JSON.stringify(result) },
                ],
              });
            }
            return reply({ content: [{ type: "text", text: JSON.stringify(result, null, 2) }] });
          } catch (err) {
            return reply({
              content: [{ type: "text", text: String(err?.message ?? err) }],
              isError: true,
            });
          }
        }
        default:
          return fail(-32601, `Method not found: ${method}`);
      }
    } catch (err) {
      return fail(-32603, String(err?.message ?? err));
    }
  });
  rl.on("close", () => process.exit(0));
}

// ------------------------------------------------------------------ entry

const argv = process.argv.slice(2);
if (argv[0] === "mcp") {
  runMcp();
} else {
  runCli(argv).catch((err) => {
    process.stderr.write(`mortex: ${err?.message ?? err}\n`);
    process.exit(1);
  });
}
