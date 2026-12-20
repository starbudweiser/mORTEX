/**
 * Afficher un mod précis dans la page Mods depuis un autre écran (Plugins SKSE, palette…).
 * La page n'est pas toujours montée quand on la demande : la demande attend qu'elle le soit.
 */
export const SELECT_MOD_EVENT = "mortex-select-mod";

let pending: string | undefined;

export function requestModSelection(modId: string): void {
  pending = modId;
  window.dispatchEvent(new CustomEvent(SELECT_MOD_EVENT, { detail: modId }));
}

/** La demande en attente, une seule fois. */
export function takeModSelection(): string | undefined {
  const id = pending;
  pending = undefined;
  return id;
}
