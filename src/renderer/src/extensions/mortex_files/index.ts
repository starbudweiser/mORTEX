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
    // l'index suit le déploiement et le jeu actif
    // fichiers abîmés : après chaque déploiement, et une fois au démarrage (le cache rend la
    // relecture rapide : seuls les fichiers changés sont relus)
    api.events.on("did-deploy", () => {
      invalidateFileIndex();
      invalidateWeight();
      setTimeout(() => void runCheck(api), 2000);
      setTimeout(() => void scanPatches(api), 3000);
    });
    api.events.on("gamemode-activated", () => {
      invalidateFileIndex();
      invalidateWeight();
      resetCheck();
      resetPatches();
      setTimeout(() => void runCheck(api), 20000);
      setTimeout(() => void scanPatches(api), 22000);
    });
    setTimeout(() => void runCheck(api), 30000);
    setTimeout(() => void scanPatches(api), 35000);
  });
  return true;
}

export default init;
