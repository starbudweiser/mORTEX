/**
 * Panneaux de réglages du moteur que la page Réglages de mORTEX redessine elle-même. Les panneaux
 * chargés à la demande (LazyComponent) ne se reconnaissent pas par leur import : leur extension
 * les inscrit ici sous un nom. Les panneaux absents de ce registre (extensions de jeu, ajouts) sont
 * affichés tels que le moteur les dessine, sous le style mORTEX.
 */
export type NativeSettingsKey = "multi-user" | "nexus-links" | "deployment";

const registry = new WeakMap<object, NativeSettingsKey>();

export function markNativeSettings<T extends object>(component: T, key: NativeSettingsKey): T {
  registry.set(component, key);
  return component;
}

export function nativeSettingsKey(component: object): NativeSettingsKey | undefined {
  return registry.get(component);
}
