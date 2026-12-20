export interface IRetoursInstallOptions {
  electron: { ipcMain: unknown; app: unknown; safeStorage: unknown; Menu?: unknown };
  getFenetre: () => unknown;
  appInfo?: () => Promise<Record<string, string | undefined>>;
  lotSupport?: () => Promise<{ name: string; data: Uint8Array } | null>;
  dossier?: string;
  menuId?: string;
  journal?: (...args: unknown[]) => void;
}
export interface IRetoursInstall {
  elementDeMenu: (options?: object) => object;
  ouvrir: () => void;
  desinstaller: () => void;
}
export function installerRetours(options: IRetoursInstallOptions): IRetoursInstall;
