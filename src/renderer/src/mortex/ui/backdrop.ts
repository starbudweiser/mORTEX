/**
 * Derrière un panneau ou une fenêtre : tout le reste de l'appli prend la classe `mx-behind`
 * (flou de 1 px et léger assombrissement, ou voile sombre, selon Réglages › Apparence ; les
 * feuilles de style décident). On marque les frères de chaque ancêtre du panneau, jusqu'à
 * <body> : le panneau et ses ancêtres restent nets, tout le reste passe derrière.
 */
import { type RefObject, useEffect } from "react";

const SKIP = /\b(mx-scrim|mat-sheet-scrim|mat-palette-scrim|modal-backdrop)\b/;

/** Passe tout le reste de la page derrière cet élément ; rend la fonction qui annule. */
export function markBehind(element: Element): () => void {
  const marked: Element[] = [];
  let node: Element | null = element;
  while (node !== null && node !== document.body && node.parentElement !== null) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (
        sibling === node ||
        sibling.tagName === "SCRIPT" ||
        sibling.tagName === "STYLE" ||
        SKIP.test(String(sibling.getAttribute("class") ?? "")) ||
        sibling.classList.contains("mx-behind")
      ) {
        continue;
      }
      sibling.classList.add("mx-behind");
      marked.push(sibling);
    }
    node = node.parentElement;
  }
  return () => marked.forEach((el) => el.classList.remove("mx-behind"));
}

/** Tant que `active`, le reste de l'appli passe derrière l'élément de `ref`. */
export function useBackdrop(ref: RefObject<Element | null>, active = true): void {
  useEffect(() => {
    if (!active || ref.current === null) return undefined;
    return markBehind(ref.current);
  }, [ref, active]);
}

/**
 * Fenêtres du moteur (react-bootstrap, ajoutées directement dans <body>) : on les suit en
 * observant seulement les enfants directs de <body>, ce qui ne coûte rien pendant le défilement.
 */
export function watchEngineModals(): () => void {
  const undo = new Map<Element, () => void>();
  const scan = () => {
    const open = new Set(
      Array.from(document.body.children).filter(
        (el) =>
          !el.matches(".modal-backdrop") &&
          (el.matches(".modal") || el.querySelector(".modal") !== null),
      ),
    );
    for (const [el, release] of undo) {
      if (!open.has(el)) {
        release();
        undo.delete(el);
      }
    }
    for (const el of open) {
      if (!undo.has(el)) undo.set(el, markBehind(el));
    }
  };
  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true });
  scan();
  return () => {
    observer.disconnect();
    undo.forEach((release) => release());
    undo.clear();
  };
}
