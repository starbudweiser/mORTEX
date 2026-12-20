import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import type { IExtensionApi } from "@/types/IExtensionContext";

// seuls les chemins et l'état comptent ici : le reste de Vortex est remplacé
vi.mock("@/contexts", () => ({ useMainContext: () => ({}) }));
vi.mock("@/extensions/mod_management/selectors", () => ({
  installPathForGame: () => "/staging/skyrimse",
}));
vi.mock("@/util/getVortexPath", () => ({ default: () => "/userdata" }));
vi.mock("@/util/selectors", () => ({ activeGameId: () => "skyrimse" }));

import { redeployStaged } from "./useCleaner";

function fakeApi() {
  const state = {
    persistent: {
      mods: { skyrimse: { "mod-a": { id: "mod-a", installationPath: "Folder A" } } },
    },
  };
  const emitAndAwait = vi.fn(() => Promise.resolve());
  const emit = vi.fn();
  return {
    api: { getState: () => state, emitAndAwait, events: { emit } } as unknown as IExtensionApi,
    emitAndAwait,
    emit,
  };
}

describe("redeployStaged", () => {
  it("redéploie le seul mod du plugin nettoyé, sans déploiement complet", async () => {
    const { api, emitAndAwait, emit } = fakeApi();
    await redeployStaged(api, path.join("/staging/skyrimse", "Folder A", "Plugin.esp"));
    expect(emitAndAwait).toHaveBeenCalledWith("deploy-single-mod", "skyrimse", "mod-a", true);
    expect(emit).not.toHaveBeenCalled();
  });

  it("retombe sur le déploiement complet quand aucun mod ne correspond", async () => {
    const { api, emitAndAwait, emit } = fakeApi();
    await redeployStaged(api, path.join("/staging/skyrimse", "Unknown", "Plugin.esp"));
    expect(emitAndAwait).not.toHaveBeenCalled();
    expect(emit).toHaveBeenCalledWith("deploy-mods", expect.any(Function));
  });

  it("ne confond pas un fichier hors du dossier des mods avec un mod", async () => {
    const { api, emitAndAwait, emit } = fakeApi();
    await redeployStaged(api, "/elsewhere/Folder A/Plugin.esp");
    expect(emitAndAwait).not.toHaveBeenCalled();
    expect(emit).toHaveBeenCalled();
  });
});
