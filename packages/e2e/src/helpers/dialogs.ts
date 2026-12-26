import type { ElectronApplication } from "@playwright/test";

export async function stubOpenDialog(
  mortexApp: ElectronApplication,
  filePath: string,
): Promise<void> {
  await mortexApp.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [path] });
  }, filePath);
}
