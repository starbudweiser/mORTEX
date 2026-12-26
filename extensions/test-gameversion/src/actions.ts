import type { MortexGameId } from "@nexusmods/vortex-api";
import { createAction } from "redux-act";

export const setGameVersion = createAction(
  "SET_GAME_VERSION",
  (gameId: MortexGameId, version: string) => ({ gameId, version }),
);
