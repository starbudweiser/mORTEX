import type { PreloadWindow } from "@mortex/shared/preload";

declare global {
  interface Window extends PreloadWindow {
    readonly __preload: true;
  }
}

export {};
