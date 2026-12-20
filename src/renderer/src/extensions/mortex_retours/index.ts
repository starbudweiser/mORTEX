/**
 * mORTEX : module de retours utilisateurs (mLOOP pour mORTEX). Un panneau latéral pour signaler un
 * problème ou proposer une idée : capture d'écran annotée, contexte choisi case par case, aperçu de
 * ce qui part, envoi chiffré. Raccourci ⌘⇧B, entrée « Send feedback » du menu Aide.
 *
 * Le code du module vit dans @vortex/shared (src/mloop) : le processus principal garde l'identité
 * d'installation chiffrée (safeStorage), le préload expose le pont `window.mortexRetours`, et cette
 * extension monte l'interface dans le renderer. Rien ne part sans aperçu validé par la personne.
 */
import path from "node:path";

import {
  creerHoteElectron,
  creerModule,
  monterModule,
  type IRetoursModule,
} from "@vortex/shared/mloop-renderer";

import type { IExtensionContext } from "../../types/IExtensionContext";
import { getApplication } from "../../util/application";
import * as fs from "../../util/fs";
import { prepareSupportBundle } from "../support_bundle/util/prepareSupportBundle";
import { retoursConfig } from "./config";
import { notifyRetours, setRetours } from "./retours";

export const OPEN_EVENT = "mortex-open-feedback";

interface IPont {
  definirActif: (actif: boolean) => Promise<unknown>;
  surOuvrir: (rappel: () => void) => () => void;
}

function init(context: IExtensionContext): boolean {
  context.once(() => {
    const pont = (window as unknown as { mortexRetours?: IPont }).mortexRetours;
    if (pont === undefined) {
      return; // préload sans pont : le module reste absent
    }
    const { api } = context;

    const host = creerHoteElectron({
      infoRenderer: () => ({
        page: (api.getState().session.base as { mainPage?: string }).mainPage,
        langue: api.locale(),
      }),
      // Le lot de support : journaux et état expurgés, sans les vidages de plantage (.dmp), qui
      // ne partent que par le formulaire de support.
      supportBundle: async () => {
        const bundle = await prepareSupportBundle(api.store, { includeDumps: false });
        try {
          const data = await fs.readFileAsync(bundle.archivePath);
          return { name: path.basename(bundle.archivePath), data: new Uint8Array(data) };
        } finally {
          await bundle.cleanup();
        }
      },
    });

    let mod: IRetoursModule | undefined;
    const core = creerModule({ host, config: retoursConfig });
    mod = monterModule({
      core,
      stockage: host.storage,
      langue: () => api.locale(),
      versionApp: getApplication().version,
      onChange: () => {
        void pont.definirActif(mod?.estDisponible() ?? false);
        notifyRetours();
      },
    });
    setRetours(mod);
    void pont.definirActif(mod.estDisponible());
    const ouvrir = () => {
      if (mod?.estDisponible()) mod.basculer();
    };
    pont.surOuvrir(ouvrir);
    api.events.on(OPEN_EVENT, ouvrir);
  });
  return true;
}

export default init;
