/**
 * Accord pour les agents IA : quand le réglage est actif (par défaut), un changement demandé par
 * la ligne de commande ou le serveur MCP attend « Appliquer » dans la feuille « … demande à
 * modifier votre installation ». Les lectures passent librement.
 */
import type { IconName } from "../ui/icons";

/** Commandes qui ne changent rien : jamais d'accord à demander. */
export const READ_ONLY_COMMANDS = new Set([
  "status",
  "games",
  "profiles",
  "mods",
  "plugins",
  "snapshots",
  "collections",
  "collection.progress",
  "collection.url",
  "mods.conflicts",
  "state.get",
  "dialogs",
  "notifications",
  "fomod",
  "page.open",
  "mods.updates",
  "downloads",
  "tools",
  "settings",
  "crashes",
  "saves",
  "saves.mod",
  "versions",
  "files.find",
  "files.check",
  "textures.weight",
  "disk.usage",
  "bottle",
  "plugin.clean.check",
  "plugins.problems",
  "skse.check",
]);

/** Changements qui ne touchent ni aux mods ni aux plugins : pas de point Time Machine avant. */
export const NO_SNAPSHOT_COMMANDS = new Set([
  "dialog.answer",
  "notification.action",
  "notification.dismiss",
  "fomod.select",
  "fomod.next",
  "fomod.back",
  "fomod.cancel",
  "collection.pause",
  "collection.resume",
  "setting.set",
  "snapshot.create",
  "snapshot.restore",
  "versions.restore",
  "report.create",
  "play",
  "tool.run",
]);

export interface IChange {
  command: string;
  args: Record<string, unknown>;
}

export interface IApprovalRequest {
  id: number;
  agent: string;
  reason?: string;
  changes: IChange[];
  resolve: (approved: boolean) => void;
}

type Listener = (queue: IApprovalRequest[]) => void;

let queue: IApprovalRequest[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((l) => l(queue));

export function subscribeApprovals(listener: Listener): () => void {
  listeners.add(listener);
  listener(queue);
  return () => {
    listeners.delete(listener);
  };
}

/** Délai au-delà duquel une demande sans réponse est refusée. */
const WAIT_MS = 15 * 60_000;

/** Montre la demande et attend la réponse de l'utilisateur (refus au bout de 15 min). */
export function requestApproval(
  agent: string,
  changes: IChange[],
  reason?: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    const id = nextId++;
    const finish = (approved: boolean) => {
      clearTimeout(timer);
      queue = queue.filter((r) => r.id !== id);
      notify();
      resolve(approved);
    };
    const timer = setTimeout(() => finish(false), WAIT_MS);
    queue = [...queue, { id, agent, reason, changes, resolve: finish }];
    notify();
  });
}

type TFn = (key: string, options?: Record<string, unknown>) => string;

const s = (v: unknown): string =>
  typeof v === "string" ? v : v === undefined ? "" : JSON.stringify(v);
// mêmes mots que l'exécution (`bool` des commandes), sinon la feuille dirait le contraire
const on = (v: unknown) => v !== false && v !== "false" && v !== "off" && v !== "no";

/** Une ligne lisible pour un changement : icône, phrase, domaine touché. */
export function describeChange(
  t: TFn,
  change: IChange,
): { icon: IconName; label: string; area: string } {
  const row = describeOne(t, change);
  const deploy = change.args.deploy;
  return deploy === true || deploy === "true" || deploy === "on" || deploy === "yes"
    ? { ...row, label: t("{{change}}, then deploy", { change: row.label }) }
    : row;
}

function describeOne(t: TFn, change: IChange): { icon: IconName; label: string; area: string } {
  const a = change.args;
  const mods = t("Mods");
  const plugins = t("Plugins");
  const order = t("Load order");
  switch (change.command) {
    case "mod.enable":
      return {
        icon: "cube",
        label: on(a.enabled)
          ? t("Enable the mod {{mod}}", { mod: s(a.modLabel ?? a.mod) })
          : t("Disable the mod {{mod}}", { mod: s(a.modLabel ?? a.mod) }),
        area: mods,
      };
    case "mod.remove":
      return {
        icon: "cube",
        label: t("Uninstall the mod {{mod}}", { mod: s(a.modLabel ?? a.mod) }),
        area: mods,
      };
    case "mod.update":
      return {
        icon: "up",
        label: t("Update the mod {{mod}}", { mod: s(a.modLabel ?? a.mod) }),
        area: mods,
      };
    case "mod.order":
      return {
        icon: "list",
        label:
          a.rule === "before"
            ? t("Load {{mod}} before {{other}}", {
                mod: s(a.modLabel ?? a.mod),
                other: s(a.otherLabel ?? a.other),
              })
            : a.rule === "after"
              ? t("Load {{mod}} after {{other}}", {
                  mod: s(a.modLabel ?? a.mod),
                  other: s(a.otherLabel ?? a.other),
                })
              : t("Remove the order rule between {{mod}} and {{other}}", {
                  mod: s(a.modLabel ?? a.mod),
                  other: s(a.otherLabel ?? a.other),
                }),
        area: mods,
      };
    case "mods.conflicts.suggested":
      return { icon: "list", label: t("Settle the file conflicts as suggested"), area: mods };
    case "deploy":
      return { icon: "down", label: t("Deploy the mods"), area: t("Game folder") };
    case "install":
      return {
        icon: "down",
        label:
          a.path === undefined && typeof a.url === "string"
            ? t("Download and install {{link}}", { link: a.url })
            : t("Install {{file}}", { file: s(a.path).split("/").pop() }),
        area: mods,
      };
    case "download.install":
      return {
        icon: "down",
        label: t("Install the download {{name}}", { name: s(a.download ?? a.id) }),
        area: mods,
      };
    case "plugin.enable":
      return {
        icon: "plug",
        label: on(a.enabled)
          ? t("Enable the plugin {{plugin}}", { plugin: s(a.plugin) })
          : t("Disable the plugin {{plugin}}", { plugin: s(a.plugin) }),
        area: plugins,
      };
    case "plugin.move":
      return {
        icon: "list",
        label:
          a.before !== undefined
            ? t("Place {{plugin}} before {{other}}", { plugin: s(a.plugin), other: s(a.before) })
            : a.after !== undefined
              ? t("Place {{plugin}} after {{other}}", { plugin: s(a.plugin), other: s(a.after) })
              : t("Place {{plugin}} at position {{position}}", {
                  plugin: s(a.plugin),
                  position: s(a.position),
                }),
        area: order,
      };
    case "plugin.light":
      return {
        icon: "plug",
        label: on(a.light)
          ? t("Make {{plugin}} a light plugin", { plugin: s(a.plugin) })
          : t("Make {{plugin}} a regular plugin", { plugin: s(a.plugin) }),
        area: plugins,
      };
    case "plugins.sort":
      return { icon: "list", label: t("Sort the load order with LOOT"), area: order };
    case "plugin.clean":
      return {
        icon: "flask",
        label: t("Clean {{plugin}}", { plugin: s(a.plugin) }),
        area: t("Original kept"),
      };
    case "plugin.clean.undo":
      return { icon: "undo", label: t("Put back a cleaned plugin"), area: plugins };
    case "plugins.problem.fix":
      return {
        icon: "plug",
        label: t("Apply “{{choice}}” to the problem {{problem}}", {
          choice: s(a.choice),
          problem: s(a.problem),
        }),
        area: plugins,
      };
    case "plugins.problems.fix_all":
      return {
        icon: "plug",
        label: t("Apply the suggested fix to every plugin problem"),
        area: plugins,
      };
    case "plugins.problem.undo":
      return { icon: "undo", label: t("Undo a plugin fix"), area: plugins };
    case "profile.switch":
      return {
        icon: "user",
        label: t("Switch to the profile {{profile}}", { profile: s(a.profile ?? a.id) }),
        area: t("Profiles"),
      };
    case "profile.create":
      return {
        icon: "user",
        label: t("Create the profile {{profile}}", { profile: s(a.name) }),
        area: t("Profiles"),
      };
    case "profile.rename":
      return {
        icon: "user",
        label: t("Rename the profile {{profile}} to {{name}}", {
          profile: s(a.profile ?? a.id),
          name: s(a.name),
        }),
        area: t("Profiles"),
      };
    case "profile.delete":
      return {
        icon: "user",
        label: t("Delete the profile {{profile}}", { profile: s(a.profile ?? a.id) }),
        area: t("Profiles"),
      };
    case "game.switch":
      return {
        icon: "pad",
        label: t("Switch to the game {{game}}", { game: s(a.id) }),
        area: t("Games"),
      };
    case "snapshot.create":
      return {
        icon: "clock",
        label: t("Take a Time Machine restore point"),
        area: t("Time Machine"),
      };
    case "snapshot.restore":
      return {
        icon: "clock",
        label: t("Restore the restore point {{id}}", { id: s(a.id) }),
        area: t("Time Machine"),
      };
    case "report.create":
      return {
        icon: "down",
        label: t("Create a problem report in Downloads"),
        area: t("Diagnosis"),
      };
    case "versions.restore":
      return {
        icon: "undo",
        label: t("Put the game version {{id}} back", { id: s(a.id) }),
        area: t("Time Machine"),
      };
    case "setting.set":
      return {
        icon: "gear",
        label: t("Set {{key}} to {{value}}", { key: s(a.key), value: s(a.value) }),
        area: t("Settings"),
      };
    case "play":
      return { icon: "play", label: t("Start the game"), area: t("Game") };
    case "tool.run":
      return {
        icon: "play",
        label: t("Start the tool {{tool}}", { tool: s(a.tool) }),
        area: t("Game"),
      };
    case "dialog.answer":
      return {
        icon: "info",
        label:
          t("Answer “{{action}}” to the question “{{question}}”", {
            action: s(a.action),
            question: s(a.question),
          }) + (a.values !== undefined ? ` (${s(a.values)})` : ""),
        area: t("Window"),
      };
    case "notification.action":
      return {
        icon: "bell",
        label: t("Press “{{action}}” in a notification", { action: s(a.action) }),
        area: t("Window"),
      };
    case "notification.dismiss":
      return { icon: "bell", label: t("Close a notification"), area: t("Window") };
    case "fomod.select":
      return {
        icon: "list",
        label: t("Choose {{options}} in the installer", { options: s(a.options) }),
        area: t("Installer"),
      };
    case "fomod.next":
      return { icon: "chev", label: t("Go to the next installer step"), area: t("Installer") };
    case "fomod.back":
      return { icon: "chev", label: t("Go back one installer step"), area: t("Installer") };
    case "fomod.cancel":
      return { icon: "x", label: t("Cancel the installer"), area: t("Installer") };
    case "collection.pause":
      return {
        icon: "pause",
        label: t("Pause the collection {{collection}}", { collection: s(a.collection) }),
        area: t("Collections"),
      };
    case "collection.resume":
      return {
        icon: "play",
        label: t("Resume the collection {{collection}}", { collection: s(a.collection) }),
        area: t("Collections"),
      };
    default:
      return { icon: "more", label: change.command, area: "" };
  }
}

/** Deux lettres pour la pastille de l'agent. */
export const agentTile = (agent: string): string => {
  const known: Record<string, string> = {
    "claude-code": "CC",
    "claude code": "CC",
    "claude-ai": "CD",
    "claude desktop": "CD",
    cursor: "CU",
    codex: "CX",
    "codex-mcp-client": "CX",
    "visual studio code": "VS",
    windsurf: "WS",
    terminal: ">_",
  };
  const key = agent.trim().toLowerCase();
  if (known[key] !== undefined) return known[key];
  const words = agent.split(/[\s_-]+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : agent.slice(0, 2)).toUpperCase();
};
