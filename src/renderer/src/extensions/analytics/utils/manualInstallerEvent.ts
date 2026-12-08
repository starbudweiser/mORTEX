import type { VortexGameId } from "@vortex/shared";

import type { IExtensionApi } from "../../../types/IExtensionContext";
import type { IModReference } from "../../mod_management/types/IMod";

/** the destination's max length; the backend rejects longer values */
const MAX_DESTINATION_LENGTH = 256;

export interface ManualInstallerEventContext {
  /** the internally managed game id of the game the mod installed into */
  gameId: VortexGameId;
  /** the folder the mod installed to, relative to the game root: "" is the game
   *  root, and the separators are the platform's */
  destination: string;
  /** the nexus ids of the mod file, when the archive comes from Nexus Mods */
  modReference: IModReference | undefined;
}

/**
 * The event's destination for a Vortex staging-relative folder: forward slashes with a
 * leading and a trailing one, the empty folder being the game root. Values longer than
 * 256 characters are truncated, which drops the trailing slash and is how a truncated
 * value is told apart.
 */
export function buildTelemetryDestination(folder: string): string {
  const segments = folder
    .replace(/[\\/]+/g, "/")
    .split("/")
    .filter((segment) => segment !== "");
  return `/${segments.join("/")}${segments.length > 0 ? "/" : ""}`.slice(0, MAX_DESTINATION_LENGTH);
}

/** the event only allows ids from 1, and anything else means the string held no Nexus id */
const toNexusId = (value: string | undefined): number | null => {
  if (value === undefined || !/^\d+$/.test(value)) {
    return null;
  }
  const parsed = parseInt(value, 10);
  return parsed > 0 ? parsed : null;
};

const nexusIdsOf = (modReference: IModReference | undefined) => {
  // a file id is only ever reported together with a mod id, like the nexus uids do
  const modId = toNexusId(modReference?.repo?.modId);
  return {
    mod_id: modId,
    file_id: modId === null ? null : toNexusId(modReference?.repo?.fileId),
  };
};

/**
 * mORTEX never sends the manual_installer telemetry event.
 *
 * Vortex reports the folder picked in the Manual Installer to the internal `/telemetry/events`
 * endpoint of the Nexus Mods v3 API, an integration internal to Vortex that third-party
 * applications are not authorised to use. Nothing is sent here. Never rejects.
 */
export function emitManualInstallerEvent(
  _api: IExtensionApi,
  _context: ManualInstallerEventContext,
): Promise<void> {
  return Promise.resolve();
}
