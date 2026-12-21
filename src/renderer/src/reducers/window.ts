import * as actions from "../actions/window";
import { actionsToReducerSpec } from "./builder";

export const defaultState = {
  maximized: false,
  zoomFactor: 1.0,
  position: { x: 0, y: 0 },
  size: {},
  tabsMinimized: false,
  customTitlebar: true,
  useModernLayout: true,
  matSkin: true,
  matTheme: "dark" as "dark" | "light" | "auto",
  matTextScale: 1,
  matLegibleFont: false,
  menubarUpdateCount: true,
  matAccent: "logo",
  agentApproval: true,
  matBackdrop: "blur" as "blur" | "dim" | "none",
  matFx: false,
  matFxOff: [] as string[],
};

/**
 * reducer for changes to the window state
 */
export const windowReducer = actionsToReducerSpec(defaultState, actions, {
  setCustomTitlebar: (state, payload) => ({ ...state, customTitlebar: payload }),
  // la nouvelle interface est la seule : le réglage ne peut plus être coupé
  setMatSkin: (state) => ({ ...state, matSkin: true }),
  setMatTheme: (state, payload) => ({ ...state, matTheme: payload }),
  setMatTextScale: (state, payload) => ({ ...state, matTextScale: payload }),
  setMatLegibleFont: (state, payload) => ({ ...state, matLegibleFont: payload }),
  setMenubarUpdateCount: (state, payload) => ({ ...state, menubarUpdateCount: payload }),
  setMatAccent: (state, payload) => ({ ...state, matAccent: payload }),
  setAgentApproval: (state, payload) => ({ ...state, agentApproval: payload }),
  setMatBackdrop: (state, payload) => ({ ...state, matBackdrop: payload }),
  setMatFx: (state, payload) => ({ ...state, matFx: payload }),
  setMatFxItem: (state, payload: { key: string; on: boolean }) => {
    const off = (state.matFxOff ?? []).filter((key: string) => key !== payload.key);
    return { ...state, matFxOff: payload.on ? off : [...off, payload.key] };
  },
  setMaximized: (state, payload) => ({ ...state, maximized: payload }),
  setTabsMinimized: (state, payload) => ({ ...state, tabsMinimized: payload }),
  setUseModernLayout: (state) => ({ ...state, useModernLayout: true }),
  setWindowPosition: (state, payload) => ({ ...state, position: payload }),
  setWindowSize: (state, payload) => ({ ...state, size: payload }),
  setZoomFactor: (state, payload) => ({ ...state, zoomFactor: payload }),
});
