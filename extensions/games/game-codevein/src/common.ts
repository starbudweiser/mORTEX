import path from "path";

import { MortexGameId } from "@nexusmods/vortex-api";

// DAH! extension only support .pak mods.
export const MOD_FILE_EXT = ".pak";
export const GAME_ID = MortexGameId("codevein");
export const LO_FILE_NAME = "loadOrder.json";

export function modsRelPath() {
  return path.join("CodeVein", "content", "paks", "~mods");
}
