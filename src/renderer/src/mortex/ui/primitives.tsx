/**
 * Les briques de l'interface mORTEX (Flat Mat) : elles ne dépendent d'aucun composant de Vortex,
 * seulement de leurs classes `m-*` (src/stylesheets/mortex/ui.css).
 */
import React, { type FC, type ReactNode } from "react";

export const MButton: FC<{
  children: ReactNode;
  onClick?: () => void;
  kind?: "neutral" | "primary" | "danger";
  disabled?: boolean;
  title?: string;
}> = ({ children, onClick, kind = "neutral", disabled, title }) => (
  <button
    className={`m-btn m-btn-${kind}`}
    disabled={disabled}
    title={title}
    type="button"
    onClick={onClick}
  >
    {children}
  </button>
);

/** Une carte de l'Accueil : titre, ligne d'état colorée, contenu. */
export const MCard: FC<{
  title: string;
  status?: string;
  tone?: "info" | "ok" | "warn" | "neutral";
  children?: ReactNode;
}> = ({ title, status, tone = "info", children }) => (
  <section className="m-card">
    <h3>{title}</h3>
    {status !== undefined && <p className={`m-card-status m-tone-${tone}`}>{status}</p>}
    {children}
  </section>
);

/** Une ligne de carte : texte principal, détail, action à droite. */
export const MRow: FC<{ title: ReactNode; detail?: ReactNode; action?: ReactNode }> = ({
  title,
  detail,
  action,
}) => (
  <div className="m-row">
    <div className="m-row-text">
      <b>{title}</b>
      {detail !== undefined && <small>{detail}</small>}
    </div>
    {action}
  </div>
);

/** Une vérification : coche verte, ou point orange quand elle ne passe pas. */
export const MCheck: FC<{ ok: boolean; children: ReactNode }> = ({ ok, children }) => (
  <li className={ok ? "m-check ok" : "m-check warn"}>
    <span aria-hidden="true" className="m-check-mark">
      {ok ? "✓" : "!"}
    </span>
    {children}
  </li>
);

/** Une tuile chiffrée (version, rendu, place gagnée, clones). */
export const MStat: FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="m-stat">
    <small>{label}</small>
    <b>{value}</b>
  </div>
);
