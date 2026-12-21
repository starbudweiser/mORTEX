/**
 * Effets visuels expérimentaux (Réglages › Apparence, coupés par défaut). Chaque effet a sa
 * clé : elle se retrouve dans l'attribut `data-fx` de <html>, que lisent fx.css et les
 * modules de ce dossier. Maquette validée : maquettes/effets-experimentaux.html.
 */
import { useSyncExternalStore } from "react";

export type FxKey = "aurora" | "spot" | "tilt" | "ember" | "depth" | "grain" | "stagger";

export interface FxEffect {
  key: FxKey;
  label: string;
  hint: string;
  /** l'effet reste possible en thème clair (sable) ; sinon, thème sombre seulement */
  light: boolean;
}

export const FX_EFFECTS: readonly FxEffect[] = [
  {
    key: "aurora",
    label: "Northern lights",
    hint: "An aurora behind the Home title. It rises for five seconds, then stays still.",
    light: false,
  },
  {
    key: "spot",
    label: "Light under the pointer",
    hint: "A warm glow follows the pointer over the cards and lights up their edges.",
    light: false,
  },
  {
    key: "tilt",
    label: "Cards in relief",
    hint: "Cards lean towards the pointer, then spring back.",
    light: false,
  },
  {
    key: "ember",
    label: "Embers on PLAY",
    hint: "A gleam crosses the button on hover, and sparks fly when you click it.",
    light: true,
  },
  {
    key: "depth",
    label: "Depth behind panels",
    hint: "Panels arrive with a slight bounce and the app steps back behind them.",
    light: false,
  },
  {
    key: "grain",
    label: "Matte grain",
    hint: "A very fine, still grain on the surfaces, like matte paper.",
    light: true,
  },
  {
    key: "stagger",
    label: "Page entrance",
    hint: "The title and the cards rise into place when a page opens.",
    light: false,
  },
];

/** Effets permis par le réglage et le thème en vigueur. */
export function activeEffects(
  on: boolean,
  off: readonly string[] | undefined,
  theme: "dark" | "light",
): FxKey[] {
  if (!on) return [];
  return FX_EFFECTS.filter(
    (fx) => !(off ?? []).includes(fx.key) && (theme === "dark" || fx.light),
  ).map((fx) => fx.key);
}

/** Lecture de `data-fx` hors de React (gestionnaires d'événements). */
export function fxOn(key: FxKey): boolean {
  return (document.documentElement.dataset.fx ?? "").split(" ").includes(key);
}

/* ── suivre un attribut de <html> depuis React ── */

function subscribeRoot(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-fx", "data-theme", "data-reduce-motion"],
  });
  return () => observer.disconnect();
}

/** Thème appliqué (« Automatique » compris), d'après l'attribut posé par applyTheme. */
export function useAppliedTheme(): "dark" | "light" {
  return useSyncExternalStore(subscribeRoot, () =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );
}

/** Vrai tant que l'effet est actif. */
export function useFx(key: FxKey): boolean {
  return useSyncExternalStore(subscribeRoot, () => fxOn(key));
}
