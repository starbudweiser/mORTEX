import { actionsToReducerSpec } from "../../../reducers/builder";
import * as actions from "../actions/settings";

/** settings.collections: how the collections page sorts its lists */
export interface ISettingsCollections {
  // sort order of the "added collections" list
  sortAdded: string;
  // sort order of the workshop (own collections) list
  sortWorkshop: string;
  // mORTEX (macOS): Bottled Shaders replaces Community Shaders in collections
  macRenderSubstitution: boolean;
  // which settings Bottled Shaders gets: "mortex", "keep" (the collection's) or "default"
  bottledSettingsChoice: string;
}

declare module "@/types/IState" {
  interface ISettings {
    collections: ISettingsCollections;
  }
}

const settingsReducer = actionsToReducerSpec<ISettingsCollections, typeof actions>(
  {
    sortAdded: "datedownloaded",
    sortWorkshop: "recentlyupdated",
    // mORTEX (macOS) : Bottled Shaders remplace Community Shaders dans les collections
    macRenderSubstitution: true,
    // « mortex » : réglages pour DXMT ; « keep » : ceux de la collection ; « default » : ceux de Bottled
    bottledSettingsChoice: "mortex",
  },
  actions,
  {
    setSortAdded: (state, payload) => ({ ...state, sortAdded: payload.sorting }),
    setSortWorkshop: (state, payload) => ({ ...state, sortWorkshop: payload.sorting }),
    setMacRenderSubstitution: (state, payload) => ({
      ...state,
      macRenderSubstitution: payload.enabled,
    }),
    setBottledSettingsChoice: (state, payload) => ({
      ...state,
      bottledSettingsChoice: payload.choice,
    }),
  },
);

export default settingsReducer;
