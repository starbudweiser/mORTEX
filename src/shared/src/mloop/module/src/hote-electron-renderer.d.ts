export interface IRetoursPont {
  definirActif: (actif: boolean) => Promise<unknown>;
  surOuvrir: (rappel: () => void) => () => void;
}
export interface IRetoursHote {
  storage: {
    get: (key: string) => Promise<unknown>;
    set: (key: string, value: unknown) => Promise<unknown>;
    remove: (key: string) => Promise<unknown>;
  };
  appInfo: () => Promise<Record<string, string | undefined>>;
  capturePage: () => Promise<Uint8Array>;
  resoudrePow: (challenge: unknown) => Promise<unknown>;
  supportBundle?: () => Promise<{ name: string; data: Uint8Array } | null>;
}
export function creerHoteElectron(options?: {
  pont?: unknown;
  infoRenderer?: () =>
    | Record<string, string | undefined>
    | Promise<Record<string, string | undefined>>;
  supportBundle?: () => Promise<{ name: string; data: Uint8Array } | null>;
}): IRetoursHote;
