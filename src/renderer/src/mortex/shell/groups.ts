import type { IconName } from "../ui/icons";

/**
 * Les entrées de la barre latérale, exactement celles de la maquette (ids des pages du moteur).
 * Les autres pages (Réglages du jeu, Diagnostic, pages d'extensions) restent dans ⌘K.
 */
export const SIDEBAR_GROUPS: Array<{ title: string; ids: string[] }> = [
  { title: "", ids: ["Dashboard"] },
  {
    title: "My mods",
    ids: [
      "Mods",
      "gamebryo-plugins",
      "mortex_files",
      "Collections",
      "game-profiles",
      "gamebryo-savegames",
      "tools_page",
    ],
  },
  { title: "Nexus Mods", ids: ["Browse Nexus Mods", "Downloads"] },
  {
    title: "Mac special",
    ids: ["DXMT workshop", "Time Machine", "Settings editor", "mortex_disk"],
  },
  { title: "Application", ids: ["Games", "Extensions", "application_settings"] },
];

/** Libellés propres à mORTEX, à la place du titre enregistré par le moteur. */
export const PAGE_LABELS: Record<string, string> = {
  Dashboard: "Home",
};

/** Icônes de la maquette pour chaque page. */
export const PAGE_ICONS: Record<string, IconName> = {
  Dashboard: "home",
  Mods: "cube",
  "gamebryo-plugins": "list",
  mortex_files: "folder",
  mortex_disk: "disk",
  Collections: "grid",
  "game-profiles": "user",
  "gamebryo-savegames": "box",
  tools_page: "wrench",
  game_settings: "sliders",
  "Browse Nexus Mods": "globe",
  Downloads: "down",
  "DXMT workshop": "gear",
  "Time Machine": "clock",
  "Settings editor": "sliders",
  Games: "pad",
  Extensions: "plug",
  application_settings: "gear",
  "Health check": "flask",
};
