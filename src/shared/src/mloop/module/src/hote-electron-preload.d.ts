export function exposerRetours(options: {
  contextBridge?: unknown;
  ipcRenderer: unknown;
  exposer?: (name: string, api: unknown) => void;
}): void;
