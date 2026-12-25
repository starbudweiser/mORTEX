/**
 * Les icônes de l'interface mORTEX : le jeu de la maquette validée (refonte-flat-mat.html),
 * repris à l'identique. La planche est posée une fois dans la fenêtre ; <I name="…" /> s'en sert.
 */
import React, { type FC } from "react";

export type IconName =
  | "home"
  | "user"
  | "grid"
  | "cube"
  | "list"
  | "box"
  | "down"
  | "globe"
  | "wrench"
  | "gear"
  | "sliders"
  | "clock"
  | "flask"
  | "pad"
  | "plug"
  | "search"
  | "plus"
  | "bell"
  | "chev"
  | "check"
  | "grip"
  | "more"
  | "play"
  | "refresh"
  | "up"
  | "warn"
  | "ext"
  | "undo"
  | "lock"
  | "pause"
  | "x"
  | "info"
  | "folder"
  | "file"
  | "eye"
  | "disk";

const SPRITE =
  '<symbol id="mx-i-home" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></symbol><symbol id="mx-i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></symbol><symbol id="mx-i-grid" viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></symbol><symbol id="mx-i-cube" viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></symbol><symbol id="mx-i-list" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.8" cy="6" r=".8"/><circle cx="4.8" cy="12" r=".8"/><circle cx="4.8" cy="18" r=".8"/></symbol><symbol id="mx-i-box" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></symbol><symbol id="mx-i-down" viewBox="0 0 24 24"><path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 19.5h14"/></symbol><symbol id="mx-i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z"/></symbol><symbol id="mx-i-wrench" viewBox="0 0 24 24"><path d="M15 5a4 4 0 0 0-5 5l-6 6a2.1 2.1 0 0 0 3 3l6-6a4 4 0 0 0 5-5l-2.5 2.5-2-.5-.5-2z"/></symbol><symbol id="mx-i-gear" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/></symbol><symbol id="mx-i-sliders" viewBox="0 0 24 24"><path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></symbol><symbol id="mx-i-clock" viewBox="0 0 24 24"><path d="M4.5 8A8.5 8.5 0 1 1 3.6 12"/><path d="M4.5 3.5V8H9M12 7.8V12l3 2"/></symbol><symbol id="mx-i-flask" viewBox="0 0 24 24"><path d="M9.5 3.5h5M10.5 3.5v5L5 18.5a1.6 1.6 0 0 0 1.4 2.5h11.2a1.6 1.6 0 0 0 1.4-2.5L13.5 8.5v-5"/></symbol><symbol id="mx-i-pad" viewBox="0 0 24 24"><rect x="3" y="7.5" width="18" height="9.5" rx="4.7"/><path d="M8 10.5v3.5M6.25 12.25h3.5"/><circle cx="15.5" cy="11.2" r=".8"/><circle cx="17.6" cy="13.2" r=".8"/></symbol><symbol id="mx-i-plug" viewBox="0 0 24 24"><path d="M9 3v4M15 3v4M6 7h12v4a6 6 0 0 1-12 0zM12 17v4"/></symbol><symbol id="mx-i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.2-4.2"/></symbol><symbol id="mx-i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol><symbol id="mx-i-bell" viewBox="0 0 24 24"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/></symbol><symbol id="mx-i-chev" viewBox="0 0 24 24"><path d="M6.5 9.5l5.5 5.5 5.5-5.5"/></symbol><symbol id="mx-i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></symbol><symbol id="mx-i-grip" viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/></symbol><symbol id="mx-i-more" viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/></symbol><symbol id="mx-i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></symbol><symbol id="mx-i-refresh" viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-1.8 5.6M20 4.5V11h-6.5"/></symbol><symbol id="mx-i-up" viewBox="0 0 24 24"><path d="M12 19V6M6.5 11.5L12 6l5.5 5.5"/></symbol><symbol id="mx-i-warn" viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.4v.1"/></symbol><symbol id="mx-i-ext" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></symbol><symbol id="mx-i-undo" viewBox="0 0 24 24"><path d="M9 7L4.5 11.5 9 16M4.5 11.5H15a4.5 4.5 0 0 1 0 9h-3"/></symbol><symbol id="mx-i-lock" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></symbol><symbol id="mx-i-pause" viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></symbol><symbol id="mx-i-x" viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></symbol><symbol id="mx-i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.7v.1"/></symbol><symbol id="mx-i-folder" viewBox="0 0 24 24"><path d="M3.5 7a1.5 1.5 0 0 1 1.5-1.5h4.2l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5v8.3A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/></symbol><symbol id="mx-i-file" viewBox="0 0 24 24"><path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z"/><path d="M14 3.5V8h4"/></symbol><symbol id="mx-i-eye" viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></symbol><symbol id="mx-i-disk" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 14h17"/><circle cx="16.5" cy="16.5" r=".9"/></symbol>';

export const IconSprite: FC = () => (
  <svg
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: SPRITE }}
    height="0"
    style={{ position: "absolute" }}
    width="0"
  />
);

/** Une icône de la maquette ; `fill` pour les formes pleines (JOUER). */
export const I: FC<{ name: IconName; fill?: boolean; className?: string }> = ({
  name,
  fill,
  className,
}) => (
  <svg
    aria-hidden="true"
    className={["mx-i", fill ? "mx-fill" : "", className ?? ""].join(" ").trim()}
  >
    <use href={`#mx-i-${name}`} />
  </svg>
);
