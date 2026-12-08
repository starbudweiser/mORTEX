/**
 * The Steam game folder check (MOD-80) is off in mORTEX.
 *
 * Vortex scans a Steam game's folder against its depot manifests and reports what it finds
 * (files, sizes, what differs) to the internal `/telemetry/events` endpoint of the Nexus Mods v3
 * API, an integration internal to Vortex that third-party applications are not authorised to use.
 * Its only purpose is that report, so nothing is scheduled, scanned or sent here.
 */
import type { VortexGameId } from "@vortex/shared";

import type { IExtensionApi, IExtensionContext } from "../../../types/IExtensionContext";

/** Starts nothing. */
export function initGameFolderCheck(_api: IExtensionApi): void {
  // intentionally empty
}

/** Registers nothing: the dev-build action only ran the check. */
export function registerGameFolderCheckAction(_context: IExtensionContext): void {
  // intentionally empty
}

/** Queues nothing. */
export function queueGameFolderCheck(_api: IExtensionApi, _gameId: VortexGameId): void {
  // intentionally empty
}
