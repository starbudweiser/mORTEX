import type { VortexGameId } from "@vortex/shared";

import type { IExtensionApi } from "../../../types/IExtensionContext";
import type { IState } from "../../../types/IState";

/** The figures a plan run measured. */
export type PlannerPlanFigures = { readonly [figure: string]: unknown };

/**
 * mORTEX never sends planner telemetry.
 *
 * Vortex reports each game's first plan run of a session to the internal `/telemetry/events`
 * endpoint of the Nexus Mods v3 API, an integration internal to Vortex that third-party
 * applications are not authorised to use. So the planner never measures anything for it.
 */
export function isPlannerTelemetryOn(_state: IState): boolean {
  return false;
}

/** Sends nothing: see {@link isPlannerTelemetryOn}. Never rejects. */
export function emitPlannerPlanEvent(
  _api: IExtensionApi,
  _internalGameId: VortexGameId,
  _figuresOf: () => PlannerPlanFigures,
): Promise<void> {
  return Promise.resolve();
}
