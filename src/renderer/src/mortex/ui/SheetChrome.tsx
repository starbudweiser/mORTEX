/**
 * Cadre commun des panneaux (maquette « comportement des panneaux ») : poignée qu'on tire vers
 * le bas pour fermer et bouton × en haut à droite. À poser en premier enfant du panneau ; il
 * fait aussi passer le reste de l'appli derrière (ui/backdrop.ts) et ferme avec Échap.
 */
import React, { type FC, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useBackdrop } from "./backdrop";

const CLOSE_DISTANCE = 110;

export const SheetChrome: FC<{ onClose: () => void; disabled?: boolean }> = ({
  onClose,
  disabled,
}) => {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLElement | null>(null);
  const start = useRef<number | undefined>(undefined);

  useEffect(() => {
    sheet.current = ref.current?.parentElement ?? null;
  }, []);
  useBackdrop(sheet);

  useEffect(() => {
    if (disabled) return undefined;
    const onKey = (evt: KeyboardEvent) => {
      if (evt.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, disabled]);

  const move = (y: number) => {
    if (sheet.current !== null) sheet.current.style.transform = y > 0 ? `translateY(${y}px)` : "";
  };

  return (
    <div ref={ref} className="mx-chrome">
      <div
        aria-hidden
        className="mx-grab"
        title={t("Pull down to close")}
        onPointerDown={(evt) => {
          if (disabled) return;
          start.current = evt.clientY;
          sheet.current?.classList.add("mx-dragging");
          evt.currentTarget.setPointerCapture(evt.pointerId);
        }}
        onPointerMove={(evt) => {
          if (start.current !== undefined) move(Math.max(0, evt.clientY - start.current));
        }}
        onPointerUp={(evt) => {
          if (start.current === undefined) return;
          const distance = evt.clientY - start.current;
          start.current = undefined;
          sheet.current?.classList.remove("mx-dragging");
          move(0);
          if (distance > CLOSE_DISTANCE) onClose();
        }}
      >
        <i />
      </div>
      <button
        aria-label={t("Close")}
        className="mx-x"
        disabled={disabled}
        title={t("Close")}
        type="button"
        onClick={onClose}
      >
        ✕
      </button>
    </div>
  );
};
