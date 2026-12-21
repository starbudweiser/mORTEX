import { createAction } from "redux-act";

const identity = <T>(input: T): T => input;

/**
 * action to set window size in the store.
 */
export const setWindowSize = createAction(
  "STORE_WINDOW_SIZE",
  identity<{ width: number; height: number }>,
);

/**
 * action to set window position in the store.
 */
export const setWindowPosition = createAction(
  "STORE_WINDOW_POSITION",
  identity<{ x: number; y: number }>,
);

/**
 * action to set maximized in the store
 * to avoid confusion: maximize maintains window frame and fills one screen,
 * fullscreen makes the window borderless + fill the screen
 */
export const setMaximized = createAction("SET_MAXIMIZED", identity<boolean>);

export const setZoomFactor = createAction("SET_ZOOM_FACTOR", identity<number>);

export const setTabsMinimized = createAction("SET_TABS_MINIMIZED", identity<boolean>);

export const setCustomTitlebar = createAction("SET_CUSTOM_TITLEBAR", identity<boolean>);

export const setUseModernLayout = createAction("SET_USE_MODERN_LAYOUT", identity<boolean>);

/** mORTEX : active ou retire le thème Flat Mat (nouvelle interface) */
export const setMatSkin = createAction("SET_MAT_SKIN", identity<boolean>);

/** mORTEX : apparence de la nouvelle interface (sombre, clair ou selon macOS) */
export const setMatTheme = createAction("SET_MAT_THEME", identity<"dark" | "light" | "auto">);

/** mORTEX : agrandissement du texte seul (1 = 100 %) */
export const setMatTextScale = createAction("SET_MAT_TEXT_SCALE", identity<number>);

/** mORTEX : police très lisible à la place de celle du système */
export const setMatLegibleFont = createAction("SET_MAT_LEGIBLE_FONT", identity<boolean>);

/** mORTEX : couleur d'accent de la nouvelle interface */
export const setMatAccent = createAction("SET_MAT_ACCENT", identity<string>);
/** mORTEX : demander l'accord avant chaque changement d'un agent IA */
export const setAgentApproval = createAction("SET_AGENT_APPROVAL", identity<boolean>);
/** mORTEX : ce que devient l'appli derrière un panneau ou une fenêtre */
export const setMatBackdrop = createAction("SET_MAT_BACKDROP", identity<"blur" | "dim" | "none">);
/** mORTEX : effets visuels expérimentaux, tous ensemble */
export const setMatFx = createAction("SET_MAT_FX", identity<boolean>);
/** mORTEX : un effet expérimental, seul */
export const setMatFxItem = createAction("SET_MAT_FX_ITEM", identity<{ key: string; on: boolean }>);

/** mORTEX : nombre de mises à jour dans la barre de menus */
export const setMenubarUpdateCount = createAction("SET_MENUBAR_UPDATE_COUNT", identity<boolean>);
