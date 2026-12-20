// Parcours natif ajouté à turbowalk par patches/turbowalk@3.2.0.patch (addon Rust mortex-native).
declare module "turbowalk/walk_native" {
  import type { IEntry, IWalkOptions } from "turbowalk";

  /**
   * Parcours avec `linkCount`, `idStr` et `isReparsePoint`, en lisant `recurse` et `skipHidden`.
   * Sans addon, ou s'il échoue avant le premier lot, rend le résultat de `fallback`.
   */
  export function walkDetailed(
    target: string,
    callback: (entries: IEntry[]) => void,
    options: IWalkOptions | undefined,
    fallback: () => PromiseLike<void>,
  ): PromiseLike<void>;

  /** L'addon chargé, ou null s'il est absent ou désactivé (MORTEX_NO_NATIVE_WALK=1). */
  export function loadAddon(): object | null;
}
