import React, { type FC, useEffect } from "react";
import { useSelector } from "react-redux";

import { useSwitchingProfile } from "../../hooks";
import { MortexShell } from "../../mortex/shell/MortexShell";
import type { IState } from "../../types/IState";
import { watchScrollActivity } from "../../ui/utils/scroll_activity/scrollActivity";
import { ModernContentPane } from "../components/content_pane/ContentPane";
import { GameArt } from "../components/game_art/GameArt";
import { Header } from "../components/Header/Header";
import { SpineProvider } from "../components/Spine/SpineContext";
import { StatusBar } from "../components/StatusBar/StatusBar";
import { DialogLayer } from "./DialogLayer";
import { LayoutContainer } from "./LayoutContainer";
import { Menu } from "./menu/Menu";
import { ProfileSwitcher } from "./ProfileSwitcher";
import { ToastContainer } from "./ToastContainer";
import { UIBlocker } from "./UIBlocker";

export const ModernLayout: FC<React.PropsWithChildren<unknown>> = () => {
  const switchingProfile = useSwitchingProfile();

  useEffect(() => watchScrollActivity(document), []);
  // mORTEX : la nouvelle interface a sa propre fenêtre ; celle-ci reste pour l'ancienne
  const mortexUi = useSelector((state: IState) => state.settings.window.matSkin === true);
  if (mortexUi) {
    return <MortexShell />;
  }

  return (
    <SpineProvider>
      <LayoutContainer className="relative isolate flex h-full overflow-hidden bg-surface-base">
        <GameArt />

        {/* mORTEX : plus de colonne d'icônes ; la barre latérale unique (Menu) la remplace */}

        <div className="flex min-w-0 grow flex-col">
          <Header />

          <div className="flex min-h-0 grow">
            {switchingProfile ? (
              <ProfileSwitcher />
            ) : (
              <>
                <Menu />

                <ModernContentPane />
              </>
            )}

            <DialogLayer />

            <ToastContainer />
          </div>

          <StatusBar />
        </div>
      </LayoutContainer>

      <UIBlocker />
    </SpineProvider>
  );
};
