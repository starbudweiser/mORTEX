/**
 * La fenêtre de mORTEX, telle que la maquette (« win ») : bandeau, colonnes (barre latérale,
 * contenu, panneau de détail), barre d'état. Le contenu affiche la page ouverte du moteur : une
 * page mORTEX là où elle existe, la page d'origine en attendant les autres.
 */
import React, { type FC, useEffect, useState } from "react";

import { useWindowContext } from "@/contexts";
import { useSwitchingProfile } from "@/hooks";
import { ModernContentPane } from "@/views/components/content_pane/ContentPane";
import { SpineProvider } from "@/views/components/Spine/SpineContext";
import { DialogLayer } from "@/views/layout/DialogLayer";
import { LayoutContainer } from "@/views/layout/LayoutContainer";
import { ToolsProvider } from "@/views/layout/menu/context/ToolsContext";
import { ProfileSwitcher } from "@/views/layout/ProfileSwitcher";
import { ToastContainer } from "@/views/layout/ToastContainer";
import { UIBlocker } from "@/views/layout/UIBlocker";

import { useRecordPlays } from "../engine/usePlays";
import { usePlay } from "../engine/useShell";
import { FxLayer } from "../fx/FxLayer";
import { watchEngineModals } from "../ui/backdrop";
import { IconSprite } from "../ui/icons";
import { AgentApprovalSheet } from "./AgentApprovalSheet";
import { AgentsSheet } from "./AgentsSheet";
import { FomodPatchesLayer } from "./FomodPatchesLayer";
import { FomodSkseSheet } from "./FomodSkseSheet";
import { GameVersionLayer } from "./GameVersionLayer";
import { InspectorSlotContext } from "./inspector";
import { PapyrusSheet } from "./PapyrusSheet";
import { PluginsReportLayer } from "./PluginsReportLayer";
import { SaveGuardLayer } from "./SaveGuardLayer";
import { Sidebar } from "./Sidebar";
import { SkseSheet } from "./SkseSheet";
import { StatusBar } from "./StatusBar";
import { Titlebar } from "./Titlebar";

/** « Lancer » depuis l'icône de mORTEX dans la barre des menus du Mac. */
const MenuBarLaunch: FC = () => {
  const { play } = usePlay();
  useEffect(
    () =>
      window.api?.menu?.onActivityAction?.((action) => {
        if (action === "launch") play();
      }),
    [play],
  );
  return null;
};

/** Note les démarrages du jeu (dernière partie par profil). */
const PlayLog: FC = () => {
  useRecordPlays();
  return null;
};

export const MortexShell: FC = () => {
  const switchingProfile = useSwitchingProfile();
  const { menuIsCollapsed } = useWindowContext();
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  // fenêtres du moteur (confirmations, installateurs) : le reste de l'appli passe derrière
  useEffect(() => watchEngineModals(), []);

  return (
    <SpineProvider>
      <ToolsProvider>
        <LayoutContainer className="mx-host">
          <div className="mx-win">
            <IconSprite />
            <MenuBarLaunch />
            <PlayLog />
            <FxLayer />
            <AgentsSheet />
            <SkseSheet />
            <PapyrusSheet />
            <AgentApprovalSheet />
            <FomodSkseSheet />
            <FomodPatchesLayer />
            <SaveGuardLayer />
            <GameVersionLayer />
            <PluginsReportLayer />
            <Titlebar />
            <InspectorSlotContext.Provider value={{ slot, setOpen: setInspectorOpen }}>
              <div
                className="mx-main"
                data-insp={inspectorOpen ? "1" : "0"}
                data-sb={menuIsCollapsed ? "icons" : undefined}
              >
                {switchingProfile ? (
                  <ProfileSwitcher />
                ) : (
                  <>
                    <Sidebar />
                    <section className="mx-content mx-pane">
                      <ModernContentPane />
                    </section>
                    <div ref={setSlot} className="mx-inslot" hidden={!inspectorOpen} />
                  </>
                )}
              </div>
            </InspectorSlotContext.Provider>
            <StatusBar />
            <DialogLayer />
            <ToastContainer />
          </div>
        </LayoutContainer>
        <UIBlocker />
      </ToolsProvider>
    </SpineProvider>
  );
};
