/**
 * Applique les réglages « Apparence » de la nouvelle interface : thème (sombre, clair ou
 * selon macOS), taille du texte seul et police très lisible. Tout passe par un attribut ou
 * une variable CSS sur la page ; les feuilles de style font le reste.
 */
import { useEffect } from "react";
import { useSelector } from "react-redux";

import { zoomFromState } from "@/extensions/settings_interface/utils/zoom";
import type { IState } from "@/types/IState";
import { getWindowId } from "@/util/preloadAccess";
import { applyTheme } from "@/util/theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function useAppearance(active: boolean): void {
  const theme = useSelector((state: IState) => state.settings.window.matTheme ?? "dark");
  const textScale = useSelector((state: IState) => state.settings.window.matTextScale ?? 1);
  const legible = useSelector((state: IState) => state.settings.window.matLegibleFont === true);
  const accent = useSelector((state: IState) => state.settings.window.matAccent ?? "logo");
  const backdrop = useSelector((state: IState) => state.settings.window.matBackdrop ?? "blur");

  // derrière un panneau : flou léger, voile sombre ou rien (feuilles de style + ui/backdrop.ts)
  useEffect(() => {
    const root = document.documentElement;
    if (!active) {
      delete root.dataset.backdrop;
      return undefined;
    }
    root.dataset.backdrop = backdrop;
    return () => {
      delete root.dataset.backdrop;
    };
  }, [active, backdrop]);

  // couleur d'accent : un attribut sur la page, les feuilles de style font le reste
  useEffect(() => {
    const root = document.documentElement;
    if (!active) {
      delete root.dataset.accent;
      return undefined;
    }
    root.dataset.accent = accent;
    return () => {
      delete root.dataset.accent;
    };
  }, [active, accent]);

  // thème : « Automatique » suit macOS, y compris quand il change en cours de route
  useEffect(() => {
    if (!active) return undefined;
    if (theme !== "auto") {
      applyTheme(theme);
      return () => applyTheme("dark");
    }
    const media = window.matchMedia(DARK_QUERY);
    const follow = () => applyTheme(media.matches ? "dark" : "light");
    follow();
    media.addEventListener("change", follow);
    return () => {
      media.removeEventListener("change", follow);
      applyTheme("dark");
    };
  }, [active, theme]);

  // taille du texte : les tailles de la nouvelle interface sont multipliées par --mx-ts
  useEffect(() => {
    const root = document.documentElement;
    if (!active || textScale === 1) {
      root.style.removeProperty("--mx-ts");
      return undefined;
    }
    root.style.setProperty("--mx-ts", String(textScale));
    return () => {
      root.style.removeProperty("--mx-ts");
    };
  }, [active, textScale]);

  useEffect(() => {
    document.body.classList.toggle("mx-legible", active && legible);
    return () => document.body.classList.remove("mx-legible");
  }, [active, legible]);

  // Bandeau (règle Socle) : le logo commence à 104 px du bord de la fenêtre quel que soit le
  // zoom (--mx-zoom), et les boutons de fenêtre, dessinés par macOS hors de la page, restent
  // centrés sur l'axe du bandeau quand sa hauteur suit la taille du texte (52 px à 100 %).
  const zoom = useSelector(zoomFromState);
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--mx-zoom", String(zoom));
    const band = active ? 52 * (0.5 + textScale * 0.5) * zoom : 52;
    const y = BUTTONS_Y + (band / 2 - 26);
    void (window as any).api?.window?.setButtonsY?.(getWindowId(), y)?.catch?.(() => undefined);
    return () => {
      root.style.removeProperty("--mx-zoom");
    };
  }, [active, textScale, zoom]);
}

/** hauteur des boutons de fenêtre (MainWindow.ts) : leur centre tombe sur l'axe réel du logo et de la puce du jeu */
const BUTTONS_Y = 18;
