/**
 * mORTEX : accès au module de retours depuis le reste de l'interface (Réglages, menu). Le module
 * est monté une seule fois par l'extension ; ce fichier garde l'instance et prévient quand son
 * état change (interrupteur, coupure à distance, retours non lus).
 */
import type { IRetoursModule } from "@vortex/shared/mloop-renderer";

let instance: IRetoursModule | undefined;
const listeners = new Set<() => void>();

export function setRetours(mod: IRetoursModule | undefined): void {
  instance = mod;
  notifyRetours();
}

export function getRetours(): IRetoursModule | undefined {
  return instance;
}

export function notifyRetours(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeRetours(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
