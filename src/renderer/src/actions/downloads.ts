import type { DownloadCheckpoint } from "@mortex/shared/download";
import { createAction } from "redux-act";

export const setDownloadCheckpoint = createAction(
  "SET_DOWNLOAD_CHECKPOINT",
  (id: string, checkpoint: DownloadCheckpoint<string>) => ({ id, checkpoint }),
);

export const clearDownloadCheckpoint = createAction("CLEAR_DOWNLOAD_CHECKPOINT", (id: string) => ({
  id,
}));
