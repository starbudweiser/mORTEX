import { MortexGameId } from "@mortex/shared";

/** The site's id: a Nexus domain to some callers, and a mORTEX game id to others. */
export const SITE_ID = "site";
/** The site as the mORTEX game that extensions and site mods are kept under. */
export const SITE_GAME_ID = MortexGameId(SITE_ID);
