import type { IRetoursHote } from "./hote-electron-renderer.js";
export interface IRetoursConfig {
  v?: number;
  enabled: boolean;
  relay: string;
  token: string;
  devKey: string;
  devName?: string;
  clientId?: string;
  appId?: string;
}
export interface IRetoursCore {
  [member: string]: unknown;
}
export function creerModule(options: { host: IRetoursHote; config: IRetoursConfig }): IRetoursCore;
