/**
 * Lumière du curseur (« spot ») et relief des cartes (« tilt ») : un seul écouteur sur la
 * page, limité à une mise à jour par image, qui ne fait rien quand la souris ne bouge pas.
 * Il pose des variables CSS sur les cartes ; fx.css dessine le halo et l'inclinaison.
 */
import { isReduceMotionActive } from "@/util/reduceMotion";

import { fxOn } from "./effects";

const GRIDS = ".mx-home, .mx-cgrid";
const CARDS = ".mx-home .mx-card, .mx-cgrid .mx-cc";
/** distance (px) à laquelle le bord d'une carte voisine commence à s'allumer */
const REACH = 160;
/** inclinaison maximale : discrète pour les cartes de l'Accueil, franche pour les collections */
const TILT_HOME = 1.6;
const TILT_COLLECTION = 7;

export function watchPointer(): () => void {
  let event: PointerEvent | null = null;
  let frame = 0;
  let lit: HTMLElement[] = [];
  let tilted: HTMLElement | null = null;

  const settle = (card: HTMLElement) => {
    card.classList.remove("mx-fx-live");
    card.style.removeProperty("--fx-rx");
    card.style.removeProperty("--fx-ry");
    const banner = card.querySelector<HTMLElement>(":scope > .mx-ban");
    banner?.style.removeProperty("--fx-px");
    banner?.style.removeProperty("--fx-py");
  };
  const dim = () => {
    lit.forEach((card) => card.style.setProperty("--fx-o", "0"));
    lit = [];
  };

  const apply = () => {
    frame = 0;
    const e = event;
    if (e === null) return;
    const target = e.target instanceof Element ? e.target : null;
    const grid = target?.closest(GRIDS) ?? null;

    if (fxOn("spot") && grid !== null) {
      // toutes les mesures d'abord, puis toutes les écritures : pas de mise en page forcée
      const cards = Array.from(grid.querySelectorAll<HTMLElement>(CARDS));
      const boxes = cards.map((card) => card.getBoundingClientRect());
      const next: HTMLElement[] = [];
      cards.forEach((card, i) => {
        const box = boxes[i];
        const dx = Math.max(box.left - e.clientX, 0, e.clientX - box.right);
        const dy = Math.max(box.top - e.clientY, 0, e.clientY - box.bottom);
        const o = Math.max(0, 1 - Math.hypot(dx, dy) / REACH);
        if (o === 0) return;
        card.style.setProperty("--fx-x", `${Math.round(e.clientX - box.left)}px`);
        card.style.setProperty("--fx-y", `${Math.round(e.clientY - box.top)}px`);
        card.style.setProperty("--fx-o", o.toFixed(2));
        next.push(card);
      });
      lit.filter((card) => !next.includes(card)).forEach((c) => c.style.setProperty("--fx-o", "0"));
      lit = next;
    } else if (lit.length > 0) {
      dim();
    }

    const card =
      fxOn("tilt") && !isReduceMotionActive() ? target?.closest<HTMLElement>(CARDS) : null;
    if (tilted !== null && tilted !== card) settle(tilted);
    tilted = card ?? null;
    if (card) {
      const box = card.getBoundingClientRect();
      const nx = (e.clientX - box.left) / box.width - 0.5;
      const ny = (e.clientY - box.top) / box.height - 0.5;
      const deg = card.classList.contains("mx-cc") ? TILT_COLLECTION : TILT_HOME;
      card.classList.add("mx-fx-live");
      card.style.setProperty("--fx-rx", `${(-ny * deg).toFixed(2)}deg`);
      card.style.setProperty("--fx-ry", `${(nx * deg).toFixed(2)}deg`);
      // la bannière d'une collection glisse sous la carte (variables posées sur elle : elles
      // ne s'héritent pas, voir @property dans fx.css)
      const banner = card.querySelector<HTMLElement>(":scope > .mx-ban");
      banner?.style.setProperty("--fx-px", `${(-nx * 10).toFixed(1)}px`);
      banner?.style.setProperty("--fx-py", `${(-ny * 8).toFixed(1)}px`);
    }
  };

  const onMove = (e: PointerEvent) => {
    event = e;
    if (frame === 0) frame = requestAnimationFrame(apply);
  };
  const onLeave = () => {
    event = null;
    dim();
    if (tilted !== null) settle(tilted);
    tilted = null;
  };

  document.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener("blur", onLeave);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("blur", onLeave);
    onLeave();
  };
}
