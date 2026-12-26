/**
 * mORTEX : page « Fichiers ». Les fichiers que le jeu voit (libres et dans les archives BSA), qui
 * les fournit et qui ils écartent ; aperçu Quick Look et extraction. Voir mortex/engine/files.
 */
import { resetCheck, runCheck } from "../../mortex/engine/files/checkRun";
import { filesContext, invalidateFileIndex } from "../../mortex/engine/files/filesApi";
import { invalidateWeight } from "../../mortex/engine/files/textureWeight";
import { resetPatches, scanPatches } from "../../mortex/engine/fomod/patchScan";
import { DiskPage } from "../../mortex/pages/DiskPage";
import { FilesPage } from "../../mortex/pages/FilesPage";
import { withMortexPage } from "../../mortex/pages/withMortexPage";
import type { IExtensionContext } from "../../types/IExtensionContext";

function init(context: IExtensionContext): boolean {
  if (process.platform !== "darwin") return true;
  const { api } = context;
  context.registerMainPage("folder", "Files", withMortexPage(FilesPage, FilesPage), {
    id: "mortex_files",
    priority: 22,
    group: "per-game",
    visible: () => filesContext(api) !== undefined,
    props: () => ({}),
  });
  context.registerMainPage("disk", "Disk space", withMortexPage(DiskPage, DiskPage), {
    id: "mortex_disk",
    priority: 67,
    group: "per-game",
    visible: () => filesContext(api) !== undefined,
    props: () => ({}),
  });
  context.once(() => {
    // l'index suit le déploiement et le jeu actif ; la vérification des fichiers et la recherche
    // de patchs n'ont chacune qu'un rendez-vous : un nouvel événement le repousse
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    const later = (task: string, delay: number, run: () => void) => {
      clearTimeout(timers.get(task));
      timers.set(task, setTimeout(run, delay));
    };
    const schedule = (check: number, patches: number) => {
      later("check", check, () => void runCheck(api));
      later("patches", patches, () => void scanPatches(api));
    };
    api.events.on("did-deploy", () => {
      invalidateFileIndex();
      invalidateWeight();
      schedule(2000, 3000);
    });
    api.events.on("gamemode-activated", () => {
      invalidateFileIndex();
      invalidateWeight();
      resetCheck();
      resetPatches();
      schedule(20000, 22000);
    });
    schedule(30000, 35000);
  });
  return true;
}

export default init;
