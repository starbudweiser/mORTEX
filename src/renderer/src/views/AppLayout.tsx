import React, { type FC, Suspense } from "react";
import { Button as ReactButton } from "react-bootstrap";
import { addStyle } from "react-bootstrap/lib/utils/bootstrapUtils";

import { MainProvider, MenuLayerProvider, PagesProvider, WindowProvider } from "../contexts";
import Spinner from "../controls/Spinner";
import { ZoomHotkeyIndicator } from "../extensions/settings_interface/components/ZoomHotkeyIndicator";
import { MutexProvider } from "../util/MutexContext";
import { DevToolsMenu } from "./components/dev_tools/DevToolsMenu";
import { ModernLayout } from "./layout";

addStyle(ReactButton, "secondary");
addStyle(ReactButton, "ad");
addStyle(ReactButton, "ghost");
addStyle(ReactButton, "link");
addStyle(ReactButton, "inverted");

export interface IBaseProps {
  className?: string;
}

export const AppLayout: FC<React.PropsWithChildren<IBaseProps>> = () => {
  return (
    <Suspense fallback={<Spinner className="suspense-spinner" />}>
      <WindowProvider>
        <MenuLayerProvider>
          <MainProvider>
            <PagesProvider>
              <MutexProvider>
                <ModernLayout />
              </MutexProvider>

              <ZoomHotkeyIndicator />

              {process.env.NODE_ENV === "development" && <DevToolsMenu />}
            </PagesProvider>
          </MainProvider>
        </MenuLayerProvider>
      </WindowProvider>
    </Suspense>
  );
};
