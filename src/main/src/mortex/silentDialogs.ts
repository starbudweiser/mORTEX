/**
 * mORTEX : en mode `--silencieux`, aucune boîte de dialogue ne doit apparaître. Le message va
 * sur la sortie d'erreur, et la réponse est celle qui annule.
 */
import { dialog } from "electron";

const say = (title: string, detail: string) =>
  process.stderr.write(`[silencieux] ${title} : ${detail}\n`);

export function silenceDialogs(): void {
  dialog.showErrorBox = (title: string, content: string) => say(title, content);
  dialog.showMessageBox = (...args: unknown[]) => {
    const options = args[args.length - 1] as Electron.MessageBoxOptions;
    say(options.title ?? options.message, options.detail ?? "");
    return Promise.resolve({ response: options.cancelId ?? 0, checkboxChecked: false });
  };
  dialog.showOpenDialog = () => Promise.resolve({ canceled: true, filePaths: [] });
  dialog.showSaveDialog = () => Promise.resolve({ canceled: true, filePath: "" });
}
