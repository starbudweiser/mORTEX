/**
 * mORTEX : étapes de la visite guidée (textes anglais, traduits dans locales/<langue>/common.json).
 * Lu aussi par mac/gen_tour_audio.py (voix enregistrées).
 * Version 3 : une étape courte par nouveauté, ancrée sur l'interface Flat Mat (attributs data-tour).
 */
export interface ITourStep {
  id: string;
  /** sélecteur de l'élément commenté ; sans lui, la bulle est centrée */
  anchor?: string;
  /** page à montrer pendant l'étape */
  page?: string;
  /** fonction exclusive au Mac */
  exclusive?: boolean;
  title: string;
  text: string;
}

export const STEPS: ITourStep[] = [
  {
    id: "welcome",
    page: "Dashboard",
    title: "Welcome to mORTEX 3",
    text: "mORTEX manages your Skyrim mods on the Mac, inside your CrossOver bottle. Version 3 has a new, simpler interface. This tour shows you what's new, one thing at a time.",
  },
  {
    id: "future",
    page: "Dashboard",
    title: "mORTEX will keep growing",
    text: "mORTEX will keep evolving and will open to other games in the future. For now, the work is reserved for Skyrim, to bring the app to maturity.",
  },
  {
    id: "game",
    anchor: '[data-tour="game-chip"]',
    title: "Your game and profile",
    text: "mORTEX finds Skyrim in your CrossOver bottles. Switch game or profile here.",
  },
  {
    id: "home",
    anchor: '[data-tour="home"]',
    page: "Dashboard",
    title: "Home",
    text: "To do lists what needs you. Before you play checks your setup before each game. Recent activity keeps every change, with a button to undo it.",
  },
  {
    id: "pages",
    anchor: '[data-tour="sidebar"]',
    title: "Rebuilt pages",
    text: "Mods, Plugins, Collections, Profiles, Saves, Downloads, Time Machine and Settings have all been rebuilt. They open faster and work the same way.",
  },
  {
    id: "palette",
    anchor: '[data-tour="palette"]',
    title: "Go anywhere with ⌘K",
    text: "Press ⌘K and type a few letters to open a page, find a mod or run a command.",
  },
  {
    id: "launch",
    anchor: '[data-tour="launch"]',
    title: "One click to play",
    text: "PLAY starts Skyrim with SKSE in its bottle. If changes are waiting, a Deploy button shows up next to it.",
  },
  {
    id: "cleaner",
    anchor: '[data-tour="plugin-more"]',
    page: "gamebryo-plugins",
    exclusive: true,
    title: "Clean a plugin",
    text: "When LOOT advises it, choose Clean in the plugin's menu. mORTEX removes the edits that change nothing and the objects deleted by mistake. The original is kept, and ⌘Z puts it back.",
  },
  {
    id: "resolve",
    anchor: '[data-tour="plugin-filters"]',
    page: "gamebryo-plugins",
    exclusive: true,
    title: "Resolve conflicts",
    text: "The Conflicts filter lists plugins with a missing master or an incompatibility. Resolve walks you through the fix, and you can undo it.",
  },
  {
    id: "light",
    anchor: '[data-tour="plugin-more"]',
    page: "gamebryo-plugins",
    title: "Make a plugin light",
    text: "If LOOT says a plugin can be light, choose Make light in its menu. It then stops using one of the 254 regular slots.",
  },
  {
    id: "skse",
    anchor: '[data-tour="home-checks"]',
    page: "Dashboard",
    exclusive: true,
    title: "SKSE plugins checked",
    text: "mORTEX reads every SKSE plugin the way the game will, and tells you which ones won't load and why. Also in ⌘K: Check the SKSE plugins.",
  },
  {
    id: "agents",
    anchor: '[data-tour="account"]',
    exclusive: true,
    title: "Connect an AI agent",
    text: "From your account menu or ⌘K, connect Claude, Codex, Cursor or another agent. It drives mORTEX through the mortex command or the built-in MCP server, with no API key.",
  },
  {
    id: "approval",
    anchor: '[data-tour="account"]',
    exclusive: true,
    title: "You approve every change",
    text: "When an agent wants to change your setup, a panel shows what it will do and why. Nothing happens until you agree, and mORTEX takes a Time Machine restore point first.",
  },
  {
    id: "timemachine",
    anchor: '[data-tour="Time Machine"]',
    page: "Time Machine",
    exclusive: true,
    title: "Time Machine for your mods",
    text: "Before each deployment, mORTEX takes a snapshot of your mods, load order and INI files. Go back in one click.",
  },
  {
    id: "dxmt",
    anchor: '[data-tour="DXMT workshop"]',
    page: "DXMT workshop",
    exclusive: true,
    title: "The DXMT workshop",
    text: "Community Shaders and ENB on a Mac: this workshop checks your bottle, explains each pitfall and fixes SSE Display Tweaks in one click.",
  },
  {
    id: "panels",
    page: "Dashboard",
    title: "Panels slide up",
    text: "Panels now rise from the bottom. Close them with the ×, by pulling the handle down, or with Esc. The app blurs slightly behind them.",
  },
  {
    id: "appearance",
    anchor: '[data-tour="application_settings"]',
    page: "application_settings",
    title: "Make it yours",
    text: "In Settings, Appearance: dark or sand theme, accent colour, text and interface size, a very legible font, and what shows behind a panel.",
  },
  {
    id: "outside",
    anchor: '[data-tour="brand"]',
    exclusive: true,
    title: "mORTEX outside its window",
    text: "The menu bar icon shows progress and launches the game. Shortcuts and Siri can deploy or take a snapshot. In the Finder, the space bar previews DDS textures and plugins.",
  },
  {
    id: "end",
    page: "Dashboard",
    title: "Ready to play!",
    text: "You can replay this tour from the Help menu. Enjoy your adventure in Skyrim!",
  },
];
