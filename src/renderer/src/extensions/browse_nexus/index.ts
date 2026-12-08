/**
 * Browse Nexus Extension
 * Provides browsing functionality for Nexus Mods collections and mods
 */

import type { IExtensionContext } from "@/types/IExtensionContext";

import { activeGameId } from "../../util/selectors";
import { modBrowsingReducer } from "./reducers/mod_browsing/modBrowsing";
import { browseModsViewsReducer } from "./reducers/mods_views/modsViews";
import { sessionReducer } from "./reducers/session/session";
import BrowseNexusPage from "./views/BrowseNexusPage";

function init(context: IExtensionContext): boolean {
  // Vortex's own state for its Browse page, kept so whatever reads it finds its defaults
  context.registerReducer(["session", "browse"], sessionReducer);
  context.registerReducer(["settings", "browseModsViews"], browseModsViewsReducer);
  context.registerReducer(["persistent", "modBrowsing"], modBrowsingReducer);

  // mORTEX : sa page Nexus Mods (maquettes validées, revue par le support de Nexus Mods) plutôt
  // que la page Browse de Vortex 2.12
  context.registerMainPage("search", "Browse Nexus Mods", BrowseNexusPage, {
    priority: 20,
    hotkey: "B",
    group: "per-game",
    visible: () => activeGameId(context.api.store.getState()) !== undefined,
    props: () => ({
      api: context.api,
    }),
    menuIcon: "search",
  });

  return true;
}

export default init;
