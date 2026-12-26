/**
 * mORTEX : exécute dans l'appli les commandes reçues par l'API de contrôle locale
 * (processus principal, `src/main/src/mortex/control.ts`), qu'elles viennent de la ligne de
 * commande `mortex` ou du serveur MCP. Les commandes sont dans commands.ts.
 *
 * Accord pour les agents : si le réglage est actif, chaque changement (tout ce qui n'est pas une
 * lecture) attend « Appliquer » dans la fenêtre, avec un point Time Machine juste avant.
 * `changes.propose` regroupe plusieurs changements sous une seule demande, avec la raison
 * donnée par l'agent.
 */
import {
  type IChange,
  NO_SNAPSHOT_COMMANDS,
  READ_ONLY_COMMANDS,
  requestApproval,
} from "../../mortex/engine/agentApproval";
import { sksePluginsView } from "../../mortex/engine/useSkse";
import type { IExtensionApi, IExtensionContext } from "../../types/IExtensionContext";
import type { IState } from "../../types/IState";
import { log } from "../../util/log";
import { assertCleanerGame, CLEANING_COMMANDS, isCleaningError } from "./cleaning";
import { COMMANDS as BASE_COMMANDS, isCommandError, findModFor } from "./commands";
import { DOMAIN_COMMANDS, isDomainError } from "./domains";

type Args = Record<string, unknown>;
type Command = (api: IExtensionApi, args: Args) => unknown;

class ApprovalError extends Error {}

const SKSE_COMMANDS: Record<string, Command> = {
  /** Plugins SKSE : lesquels ne se chargeront pas avec ce jeu et ce SKSE, et pourquoi. */
  "skse.check": async (api, args) => {
    const view = await sksePluginsView(api.getState() as IState);
    if (view === undefined) throw new ApprovalError("the active game does not use SKSE64");
    const all = args.all === true || args.all === "true";
    return {
      game: view.game,
      skse: view.skse,
      addressLibrary: view.addressLibrary,
      plugins: view.total,
      notLoading: view.failing.length,
      list: (all ? view.plugins.filter((p) => p.helper !== true) : view.failing).map((p) => ({
        file: p.file,
        name: p.name,
        version: p.version,
        author: p.author,
        loads: p.loads,
        reason: p.reason,
        supports: p.supports,
        needs: p.needs,
        mod: p.provider?.label,
      })),
    };
  },
};

const COMMANDS: Record<string, Command> = {
  ...BASE_COMMANDS,
  ...DOMAIN_COMMANDS,
  ...CLEANING_COMMANDS,
  ...SKSE_COMMANDS,
};

const approvalOn = (api: IExtensionApi) =>
  (api.getState() as IState).settings.window?.agentApproval !== false;

/** Demande l'accord (si le réglage est actif) puis prend un point Time Machine si utile. */
async function approve(
  api: IExtensionApi,
  agent: string,
  changes: IChange[],
  reason?: string,
): Promise<string | undefined> {
  if (!approvalOn(api)) return undefined;
  const ok = await requestApproval(agent, changes, reason);
  if (!ok) {
    throw new ApprovalError("The user refused these changes in mORTEX (nothing was changed).");
  }
  if (changes.every((c) => NO_SNAPSHOT_COMMANDS.has(c.command))) return undefined;
  let id: string | undefined;
  try {
    id = ((await COMMANDS["snapshot.create"](api, {})) as { id?: string } | undefined)?.id;
  } catch {
    id = undefined;
  }
  // la feuille promet de pouvoir annuler : ce qui ne se rattrape pas attend un point
  if (id === undefined && changes.some((c) => NEEDS_SNAPSHOT.has(c.command))) {
    throw new ApprovalError("No restore point could be taken, so nothing was changed.");
  }
  return id;
}

/** ce qui ne se rattrape qu'avec un point de restauration */
const NEEDS_SNAPSHOT = new Set(["mod.remove", "mod.update", "profile.delete"]);

/**
 * L'accord porte sur ce qui sera fait : noms de mods résolus avant de demander (un nom partiel
 * ne doit pas désigner en silence un autre mod), question de la boîte visée fixée et affichée.
 */
function pinTargets(api: IExtensionApi, change: IChange): IChange {
  const { modLabel: _m, otherLabel: _o, question: _q, ...args } = change.args ?? {};
  if (change.command.startsWith("mod.")) {
    for (const [key, label] of [
      ["mod", "modLabel"],
      ["other", "otherLabel"],
    ] as const) {
      if (typeof args[key] !== "string" || args[key] === "") continue;
      const mod = findModFor(api, args[key]);
      args[key] = mod.id;
      args[label] = mod.name;
    }
  }
  if (change.command === "dialog.answer") {
    const dialogs = (api.getState() as any).session.notifications.dialogs ?? [];
    const dialog =
      args.id === undefined ? dialogs[0] : dialogs.find((d: { id: string }) => d.id === args.id);
    if (dialog !== undefined) {
      args.id = dialog.id;
      args.question = dialog.title;
    }
  }
  return { command: change.command, args };
}

function offerUndo(api: IExtensionApi, agent: string, snapshotId: string | undefined) {
  if (snapshotId === undefined) return;
  api.sendNotification?.({
    id: `mortex-agent-changes-${snapshotId}`,
    type: "success",
    message: api.translate("Changes from {{agent}} applied", { replace: { agent } }),
    displayMS: 30_000,
    actions: [
      {
        title: "Undo",
        action: (dismiss: () => void) => {
          dismiss();
          void Promise.resolve(
            COMMANDS["snapshot.restore"](api, { id: snapshotId, confirm: true }),
          ).catch((err: unknown) =>
            log("warn", "could not undo the agent changes", { error: (err as Error)?.message }),
          );
        },
      },
    ],
  });
}

async function execute(api: IExtensionApi, command: string, rawArgs: Args): Promise<unknown> {
  const { _agent, _reason, ...args } = rawArgs;
  const agent = typeof _agent === "string" && _agent.trim() !== "" ? _agent.trim() : "Agent";
  const reason = typeof _reason === "string" && _reason.trim() !== "" ? _reason.trim() : undefined;

  // demande venue du processus principal (jouer, installer un lien) : l'accord seul
  if (command === "approval.ask") {
    const changes = Array.isArray(args.changes) ? (args.changes as IChange[]) : [];
    await approve(api, agent, changes, reason);
    return { approved: true };
  }

  if (command === "changes.propose") {
    const steps = Array.isArray(args.steps) ? (args.steps as IChange[]) : [];
    if (steps.length === 0) throw new ApprovalError("give at least one step");
    for (const step of steps) {
      if (
        typeof step?.command !== "string" ||
        COMMANDS[step.command] === undefined ||
        READ_ONLY_COMMANDS.has(step.command)
      ) {
        throw new ApprovalError(`not a change mORTEX can apply: ${String(step?.command)}`);
      }
    }
    if (steps.some((step) => step.command === "plugin.clean")) assertCleanerGame(api);
    const reasonText = typeof args.reason === "string" ? args.reason : reason;
    // l'accord donné dans la fenêtre vaut confirmation ; sans accord demandé, chaque étape garde la sienne
    const approved = approvalOn(api);
    const pinned = steps.map((step) => pinTargets(api, step));
    const snapshotId = await approve(api, agent, pinned, reasonText);
    const results: Array<{ command: string; ok: boolean; result?: unknown; error?: string }> = [];
    for (const step of pinned) {
      try {
        results.push({
          command: step.command,
          ok: true,
          result: await COMMANDS[step.command](
            api,
            approved ? { ...(step.args ?? {}), confirm: true } : (step.args ?? {}),
          ),
        });
      } catch (err) {
        results.push({ command: step.command, ok: false, error: (err as Error)?.message });
        break;
      }
    }
    offerUndo(api, agent, snapshotId);
    return {
      applied: results.filter((r) => r.ok).length,
      of: steps.length,
      results,
      restorePoint: snapshotId,
    };
  }

  const run = COMMANDS[command];
  if (run === undefined) {
    throw new ApprovalError(
      `unknown command "${command}" (known: ${Object.keys(COMMANDS).join(", ")})`,
    );
  }
  if (READ_ONLY_COMMANDS.has(command)) return run(api, args);
  if (command === "plugin.clean") assertCleanerGame(api);
  const pinned = pinTargets(api, { command, args });
  const snapshotId = await approve(api, agent, [pinned], reason);
  const result = await run(api, pinned.args);
  offerUndo(api, agent, snapshotId);
  return result;
}

function init(context: IExtensionContext): boolean {
  context.once(() => {
    const { api } = context;
    window.api.mortexControl?.onRequest((id, command, args) => {
      Promise.resolve()
        .then(() => execute(api, command, args ?? {}))
        .then((result) =>
          window.api.mortexControl.reply(id, true, JSON.parse(JSON.stringify(result ?? null))),
        )
        .catch((err: unknown) => {
          if (
            !isCommandError(err) &&
            !isDomainError(err) &&
            !isCleaningError(err) &&
            !(err instanceof ApprovalError)
          ) {
            log("warn", "control command failed", { command, error: (err as Error)?.message });
          }
          window.api.mortexControl.reply(
            id,
            false,
            err instanceof Error ? err.message : typeof err === "string" ? err : "command failed",
          );
        });
    });
  });
  return true;
}

export default init;
