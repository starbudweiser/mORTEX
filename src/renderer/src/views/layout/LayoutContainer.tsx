import React, { type ReactNode, type FC, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";

import { setMatSkin, setUseModernLayout } from "../../actions/window";
import { useMenuLayerContext, useWindowContext } from "../../contexts";
import { useAppearance } from "../../mortex/engine/useAppearance";
import type { IState } from "../../types/IState";
import { joinClasses } from "../../ui/utils/joinClasses";
import { applyReduceMotion, useReduceMotion } from "../../util/reduceMotion";
import startupSettings from "../../util/startupSettings";

export interface ILayoutContainerProps {
  children: ReactNode;
  className?: string;
}

/**
 * Provides the main container for the layout, applying necessary classes and refs.
 * For both layouts.
 */
export const LayoutContainer: FC<React.PropsWithChildren<ILayoutContainerProps>> = ({
  children,
  className,
}) => {
  const { isFocused, isHidpi } = useWindowContext();
  const { menuLayerOpen, setMenuLayerRef } = useMenuLayerContext();

  const dispatch = useDispatch();
  const { customTitlebar, matSkin, useModernLayout } = useSelector(
    (state: IState) => state.settings.window,
  );

  const reduceMotion = useReduceMotion();

  // Publishes the preference to the stylesheets. Startup applies it once before React
  // mounts; this keeps it in step afterwards, whether the user or the OS changed it.
  useEffect(() => {
    applyReduceMotion(reduceMotion);
  }, [reduceMotion]);

  // Add custom titlebar class on mount
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) {
      return;
    }

    initializedRef.current = true;

    if (customTitlebar) {
      document.body.classList.add("custom-titlebar-body");
    }
  }, [customTitlebar]);

  // mORTEX : la nouvelle interface (Flat Mat) est la seule. Une installation qui avait gardé
  // l'ancienne (réglage à false) est remise à jour une fois, puis l'état reste vrai.
  useEffect(() => {
    if (matSkin !== true) dispatch(setMatSkin(true));
    if (useModernLayout !== true) dispatch(setUseModernLayout(true));
  }, [matSkin, useModernLayout, dispatch]);

  useEffect(() => {
    document.body.classList.add("modern-layout");
    document.body.classList.add("skin-mat");
    return () => document.body.classList.remove("skin-mat");
  }, []);
  useAppearance(true);

  return (
    <div
      className={joinClasses([className], {
        hidpi: isHidpi,
        lodpi: !isHidpi,
        "window-focused": isFocused,
        "window-unfocused": !isFocused,
        "window-frame": customTitlebar,
        "menu-open": menuLayerOpen,
        "no-gpu-acceleration": startupSettings.disableGPU,
      })}
      key="main"
    >
      <div className="menu-layer" ref={setMenuLayerRef} />

      {children}
    </div>
  );
};
