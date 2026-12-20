import type { IRetoursCore } from "./core.js";
export interface IRetoursModule {
  ouvrir: (onglet?: "nouveau" | "retours") => void;
  fermer: () => void;
  basculer: () => void;
  activer: (actif: boolean) => Promise<unknown> | void;
  estActif: () => boolean;
  estDisponible: () => boolean;
  nonLus: () => number;
  texte: (cle: string) => string;
  [member: string]: unknown;
}
export function monterModule(options: {
  core: IRetoursCore;
  stockage: unknown;
  racine?: HTMLElement;
  langue?: () => string;
  versionApp?: string;
  onChange?: () => void;
}): IRetoursModule;
