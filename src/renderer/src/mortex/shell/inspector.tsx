/**
 * Le panneau de détail (« insp ») est la troisième colonne de la fenêtre, à côté du contenu :
 * une page y pose le sien avec <Inspector>, qui l'affiche dans cette colonne.
 */
import React, { createContext, type FC, type ReactNode, useContext, useEffect } from "react";
import { createPortal } from "react-dom";

import { usePageActive } from "../pages/withMortexPage";

export const InspectorSlotContext = createContext<{
  slot: HTMLElement | null;
  setOpen: (open: boolean) => void;
}>({ slot: null, setOpen: () => undefined });

export const Inspector: FC<{ children: ReactNode }> = ({ children }) => {
  // une page gardée montée mais masquée ne pose pas son panneau
  return usePageActive() ? <ShownInspector>{children}</ShownInspector> : null;
};

const ShownInspector: FC<{ children: ReactNode }> = ({ children }) => {
  const { slot, setOpen } = useContext(InspectorSlotContext);
  useEffect(() => {
    setOpen(true);
    return () => setOpen(false);
  }, [setOpen]);
  return slot === null
    ? null
    : createPortal(<aside className="mx-insp mx-own">{children}</aside>, slot);
};
