/**
 * Branche les effets expérimentaux : l'attribut `data-fx` de <html> (fx.css fait le reste),
 * la texture du grain, l'écouteur du curseur et les étincelles de JOUER. Rien n'est posé ni
 * écouté tant que le réglage est coupé.
 */
import React, { type FC, useEffect, useRef } from "react";
import { useSelector } from "react-redux";

import type { IState } from "@/types/IState";
import { isReduceMotionActive } from "@/util/reduceMotion";

import { Aurora } from "./aurora";
import { activeEffects, fxOn, useAppliedTheme, useFx } from "./effects";
import { watchPointer } from "./pointer";
import { ignite } from "./sparks";

/** Grain fixe : un carré de bruit calculé une fois, répété par les feuilles de style. */
function grainTexture(light: boolean): string {
  const size = 180;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx === null) return "none";
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = Math.random();
    const shade = v > 0.5 ? 255 : 0;
    image.data[i] = shade;
    image.data[i + 1] = shade;
    image.data[i + 2] = shade;
    image.data[i + 3] = Math.round(Math.abs(v - 0.5) * 2 * (light ? 12 : 9));
  }
  ctx.putImageData(image, 0, 0);
  return `url(${canvas.toDataURL("image/png")})`;
}

let grainCache: { dark: string; light: string } | undefined;

export const FxLayer: FC = () => {
  const on = useSelector((state: IState) => state.settings.window.matFx === true);
  const off = useSelector((state: IState) => state.settings.window.matFxOff);
  const theme = useAppliedTheme();
  const list = activeEffects(on, off, theme).join(" ");

  useEffect(() => {
    const root = document.documentElement;
    if (list === "") {
      delete root.dataset.fx;
      return undefined;
    }
    root.dataset.fx = list;
    return () => {
      delete root.dataset.fx;
    };
  }, [list]);

  const grain = list.split(" ").includes("grain");
  useEffect(() => {
    if (!grain) return undefined;
    grainCache ??= { dark: grainTexture(false), light: grainTexture(true) };
    const root = document.documentElement;
    root.style.setProperty("--fx-grain", grainCache.dark);
    root.style.setProperty("--fx-grain-light", grainCache.light);
    return () => {
      root.style.removeProperty("--fx-grain");
      root.style.removeProperty("--fx-grain-light");
    };
  }, [grain]);

  const pointer = /\b(spot|tilt)\b/.test(list);
  useEffect(() => (pointer ? watchPointer() : undefined), [pointer]);

  const ember = list.split(" ").includes("ember");
  useEffect(() => {
    if (!ember) return undefined;
    const onClick = (e: MouseEvent) => {
      const button = e.target instanceof Element ? e.target.closest<HTMLElement>(".mx-play") : null;
      if (button === null || (button as HTMLButtonElement).disabled || !fxOn("ember")) return;
      ignite(button, document.documentElement.dataset.theme === "light", isReduceMotionActive());
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [ember]);

  return null;
};

/** Aurore derrière le titre d'une page (Accueil) ; rien tant que l'effet est coupé. */
export const FxAurora: FC = () => {
  const on = useFx("aurora");
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!on || canvas === null) return undefined;
    const aurora = new Aurora(canvas, isReduceMotionActive);
    const page = canvas.parentElement;
    const onMove = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      aurora.pointer((e.clientX - box.left) / box.width, 1 - (e.clientY - box.top) / box.height);
    };
    const onLeave = () => aurora.pointer(0.5, 0.5);
    page?.addEventListener("pointermove", onMove, { passive: true });
    page?.addEventListener("pointerleave", onLeave);
    return () => {
      page?.removeEventListener("pointermove", onMove);
      page?.removeEventListener("pointerleave", onLeave);
      aurora.destroy();
    };
  }, [on]);

  return on ? <canvas aria-hidden="true" className="mx-fx-aurora" ref={ref} /> : null;
};
