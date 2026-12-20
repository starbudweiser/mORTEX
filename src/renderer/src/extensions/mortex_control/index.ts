/**
 * mORTEX : exécute dans l'appli les commandes reçues par l'API de contrôle locale
 * (processus principal, `src/main/src/mortex/control.ts`), qu'elles viennent de la ligne de
 * commande `mortex` ou du serveur MCP. Les commandes sont dans commands.ts.
 */
import type { IExtensionContext } from "../../types/IExtensionContext";
import { log } from "../../util/log";
import { CLEANING_COMMANDS, isCleaningError } from "./cleaning";
import { COMMANDS as BASE_COMMANDS, isCommandError } from "./commands";
import { DOMAIN_COMMANDS, isDomainError } from "./domains";

const COMMANDS = { ...BASE_COMMANDS, ...DOMAIN_COMMANDS, ...CLEANING_COMMANDS };

function init(context: IExtensionContext): boolean {
  context.once(() => {
    const { api } = context;
    window.api.mortexControl?.onRequest((id, command, args) => {
      const run = COMMANDS[command];
      if (run === undefined) {
        window.api.mortexControl.reply(
          id,
          false,
          `unknown command "${command}" (known: ${Object.keys(COMMANDS).join(", ")})`,
        );
        return;
      }
      Promise.resolve()
        .then(() => run(api, args ?? {}))
        .then((result) =>
          window.api.mortexControl.reply(id, true, JSON.parse(JSON.stringify(result ?? null))),
        )
        .catch((err: unknown) => {
          if (!isCommandError(err) && !isDomainError(err) && !isCleaningError(err)) {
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
