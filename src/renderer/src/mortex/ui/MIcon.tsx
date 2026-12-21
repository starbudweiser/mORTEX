/** Icône de l'interface mORTEX : un symbole Material (police de l'appli) ou un tracé SVG. */
import React, { type FC } from "react";

export type MIconSource = string | { name: string } | { path: string };

export const MIcon: FC<{ icon: MIconSource | undefined; className?: string }> = ({
  icon,
  className,
}) => {
  if (icon === undefined) {
    return null;
  }
  if (typeof icon === "object" && "path" in icon) {
    return (
      <svg aria-hidden="true" className={`m-icon ${className ?? ""}`} viewBox="0 0 24 24">
        <path d={icon.path} fill="currentColor" />
      </svg>
    );
  }
  const name = typeof icon === "string" ? icon : icon.name;
  return (
    <span
      aria-hidden="true"
      className={`nxm-icon nxm-icon-symbol m-icon ${className ?? ""}`}
      data-symbol={name}
    />
  );
};
