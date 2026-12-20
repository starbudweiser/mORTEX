/**
 * Points de restauration (Time Machine de mORTEX) : liste, création, restauration,
 * suppression, et écart de chacun avec la liste de mods actuelle.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";

import { useMainContext } from "@/contexts";
import type { IMod } from "@/extensions/mod_management/types/IMod";
import {
  CHANGED_EVENT,
  isAvailable,
  previousSnapshots,
  restoreSnapshot,
  takeSnapshot,
  timeMachineContext,
} from "@/extensions/time_machine/timeMachineApi";
import type { IState } from "@/types/IState";
import { deleteSnapshot, type ISnapshot, KEEP_DAYS } from "@/util/macos/timeMachine";
import { activeProfile } from "@/util/selectors";

import { modLabel } from "./useHomeData";

export interface ISnapshotChange {
  id: string;
  label: string;
  /** « added » : présent maintenant, pas dans le point ; « removed » : l'inverse ; sinon activation changée */
  kind: "added" | "removed" | "enabled" | "disabled";
}

export function useTimeMachine() {
  const { api } = useMainContext();
  const profile = useSelector(activeProfile);
  const mods = useSelector((state: IState) =>
    profile !== undefined ? state.persistent.mods[profile.gameId] : undefined,
  );
  const [snapshots, setSnapshots] = useState<ISnapshot[]>([]);
  const [available, setAvailable] = useState(true);
  const [busy, setBusy] = useState<string | undefined>(undefined);

  const refresh = useCallback(() => {
    const context = timeMachineContext(api);
    void previousSnapshots(api).then(setSnapshots);
    if (context !== undefined) void isAvailable(context).then(setAvailable);
  }, [api]);

  useEffect(() => {
    refresh();
    api.events.on(CHANGED_EVENT, refresh);
    return () => {
      api.events.removeListener(CHANGED_EVENT, refresh);
    };
  }, [api, refresh]);

  /** Ce qui changerait si l'on restaurait ce point. */
  const changes = useCallback(
    (snapshot: ISnapshot): ISnapshotChange[] => {
      const now = mods ?? {};
      const state = profile?.modState ?? {};
      const out: ISnapshotChange[] = [];
      const label = (id: string) =>
        now[id] !== undefined
          ? modLabel(now[id])
          : modLabel(
              (snapshot.mods[id] as IMod | undefined) ??
                ({ id, attributes: {} } as unknown as IMod),
            );
      for (const id of Object.keys(now)) {
        if (snapshot.mods[id] === undefined) out.push({ id, label: label(id), kind: "added" });
        else if ((state[id]?.enabled === true) !== (snapshot.modState[id]?.enabled === true)) {
          out.push({
            id,
            label: label(id),
            kind: state[id]?.enabled === true ? "enabled" : "disabled",
          });
        }
      }
      for (const id of Object.keys(snapshot.mods)) {
        if (now[id] === undefined) out.push({ id, label: label(id), kind: "removed" });
      }
      return out.sort((a, b) => a.label.localeCompare(b.label));
    },
    [mods, profile],
  );

  const run = useCallback(
    async (key: string, action: () => Promise<unknown>, failure: string) => {
      setBusy(key);
      try {
        await action();
      } catch (err) {
        api.showErrorNotification(failure, err as Error, { allowReport: false });
      } finally {
        setBusy(undefined);
        refresh();
      }
    },
    [api, refresh],
  );

  const take = useCallback(
    () => run("take", () => takeSnapshot(api, "manual"), "Failed to take a snapshot"),
    [api, run],
  );
  const restore = useCallback(
    (snapshot: ISnapshot) =>
      run(snapshot.id, () => restoreSnapshot(api, snapshot), "Failed to restore"),
    [api, run],
  );
  const remove = useCallback(
    (snapshot: ISnapshot) => {
      const context = timeMachineContext(api);
      if (context === undefined) return Promise.resolve();
      return run(snapshot.id, () => deleteSnapshot(context.root, snapshot.id), "Failed to delete");
    },
    [api, run],
  );

  const sorted = useMemo(() => [...snapshots].sort((a, b) => b.created - a.created), [snapshots]);

  return {
    api,
    profile,
    snapshots: sorted,
    available,
    busy,
    keepDays: KEEP_DAYS,
    changes,
    take,
    restore,
    remove,
  };
}
