/**
 * mORTEX : avertissements avant de retirer un mod dont la partie en cours dépend.
 *
 *  - Désinstaller : la feuille « Désinstaller … ? » remplace la confirmation habituelle ;
 *    « Annuler » y est le choix mis en avant et un point Time Machine est pris avant.
 *  - Désactiver : une bulle dit qui en dépend, avec « Annuler ».
 *
 * Sans la nouvelle interface (personne pour afficher la feuille), rien ne change.
 */
import { setModsEnabled } from "@/extensions/profile_management/actions/profiles";
import { takeSnapshot } from "@/extensions/time_machine/timeMachineApi";
import { log } from "@/logging";
import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { activeGameId, activeProfile } from "@/util/selectors";

import { modLabel } from "../useHomeData";
import { type IModUsage, modUsage } from "./saveIndex";

export interface IRemovalRequest {
  id: number;
  modName: string;
  /** les mods utilisés, avec ce que la partie leur doit */
  used: Array<{ label: string; usage: IModUsage }>;
  /** autres mods de la même désinstallation, non utilisés */
  others: number;
  resolve: (choice: IRemovalChoice) => void;
}

export type IRemovalChoice = { remove: false } | { remove: true; keepArchive: boolean };

export interface IDisableToast {
  id: number;
  label: string;
  character: string;
  undo: () => void;
}

interface IGuardState {
  removal: IRemovalRequest[];
  toast?: IDisableToast;
}

type Listener = (state: IGuardState) => void;
let guard: IGuardState = { removal: [] };
let api: IExtensionApi | undefined;
let nextId = 1;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((l) => l(guard));

/** La couche de l'interface s'abonne ; tant qu'elle est là, les avertissements sont actifs. */
export function subscribeSaveGuard(owner: IExtensionApi, listener: Listener): () => void {
  api = owner;
  listeners.add(listener);
  listener(guard);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) api = undefined;
  };
}

const labelOf = (state: IState, modId: string): string => {
  const mod = state.persistent.mods[activeGameId(state)]?.[modId];
  return mod === undefined ? modId : modLabel(mod);
};

async function usages(modIds: string[]) {
  if (api === undefined) return [];
  const out: Array<{ modId: string; label: string; usage: IModUsage }> = [];
  for (const modId of modIds) {
    try {
      const usage = await modUsage(api, modId);
      if (usage !== undefined) out.push({ modId, label: labelOf(api.getState(), modId), usage });
    } catch (err) {
      log("warn", "save usage check failed", { modId, error: (err as Error).message });
    }
  }
  return out;
}

/**
 * Avant une désinstallation. undefined : aucun de ces mods n'est utilisé par la partie, la
 * confirmation habituelle s'applique. Sinon le choix fait dans la feuille ; s'il est de
 * désinstaller, le point Time Machine est déjà pris.
 */
export async function confirmRemoval(modIds: string[]): Promise<IRemovalChoice | undefined> {
  if (api === undefined || listeners.size === 0) return undefined;
  const used = await usages(modIds);
  if (used.length === 0) return undefined;
  const state = api.getState();
  const choice = await new Promise<IRemovalChoice>((resolve) => {
    const id = nextId++;
    const finish = (c: IRemovalChoice) => {
      guard = { ...guard, removal: guard.removal.filter((r) => r.id !== id) };
      notify();
      resolve(c);
    };
    guard = {
      ...guard,
      removal: [
        ...guard.removal,
        {
          id,
          modName: modIds.length === 1 ? labelOf(state, modIds[0]!) : used[0]!.label,
          used: used.map(({ label, usage }) => ({ label, usage })),
          others: modIds.length - used.length,
          resolve: finish,
        },
      ],
    };
    notify();
  });
  if (choice.remove && api !== undefined) {
    await takeSnapshot(api, "manual").catch((err) =>
      log("warn", "snapshot before removal failed", { error: (err as Error).message }),
    );
  }
  return choice;
}

/** Après une désactivation : la bulle, si la partie dépend de l'un de ces mods. */
export function warnDisabled(modIds: string[]): void {
  if (api === undefined || listeners.size === 0) return;
  const owner = api;
  const profileId = activeProfile(owner.getState())?.id;
  // directement dans le profil : la liste des mods n'a pas encore vu la désactivation
  const undo = () => {
    if (profileId !== undefined) void setModsEnabled(owner, profileId, modIds, true);
  };
  void usages(modIds).then((used) => {
    if (used.length === 0) return;
    const first = used[0]!;
    if (toastTimer !== undefined) clearTimeout(toastTimer);
    const id = nextId++;
    guard = {
      ...guard,
      toast: {
        id,
        label: used.length === 1 ? first.label : `${first.label} +${used.length - 1}`,
        character: first.usage.character,
        undo: () => {
          dismissToast(id);
          undo();
        },
      },
    };
    notify();
    toastTimer = setTimeout(() => dismissToast(id), 12_000);
  });
}

export function dismissToast(id: number): void {
  if (guard.toast?.id !== id) return;
  guard = { ...guard, toast: undefined };
  notify();
}
