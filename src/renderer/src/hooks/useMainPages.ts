import { type ComponentType } from "react";

import { useExtensionObjects } from "../ExtensionProvider";
import { SavegamesPage } from "../mortex/pages/SavegamesPage";
import { withMortexPage } from "../mortex/pages/withMortexPage";
import type { IRegisteredExtension } from "../types/extensions";
import type { IMainPageOptions } from "../types/IExtensionContext";
import type { IMainPage } from "../types/IMainPage";

const trueFunc = () => true;

const emptyFunc = () => ({});

/**
 * Pages d'extensions vivant hors de l'application (dossier extensions/) : la page mORTEX est
 * branchée ici, par l'identifiant de la page, sans toucher au code de l'extension d'origine.
 */
const MORTEX_PAGES: Record<string, ComponentType<any>> = {
  "gamebryo-savegames": SavegamesPage,
};
const wrapped = new WeakMap<ComponentType<any>, ComponentType<any>>();
const withMortex = (id: string, component: ComponentType<any>): ComponentType<any> => {
  const mortex = MORTEX_PAGES[id];
  if (mortex === undefined) return component;
  let result = wrapped.get(component);
  if (result === undefined) {
    result = withMortexPage(component, mortex);
    wrapped.set(component, result);
  }
  return result;
};

const registerMainPage = (
  _instanceGroup: undefined,
  extInfo: Partial<IRegisteredExtension>,
  icon: string,
  title: string,
  component: ComponentType<React.PropsWithChildren<unknown>>,
  options: IMainPageOptions,
): IMainPage => {
  return {
    id: options.id || title,
    icon,
    menuIcon: options.menuIcon ?? (options.mdi ? { path: options.mdi } : undefined),
    title,
    component: withMortex(options.id || title, component),
    propsFunc: options.props || emptyFunc,
    visible: options.visible || trueFunc,
    group: options.group,
    isClassicOnly: options.isClassicOnly,
    isModernOnly: options.isModernOnly,
    newLayout: options.newLayout,
    badge: options.badge,
    activity: options.activity,
    menuBadge: options.menuBadge,
    isTranslucent: options.isTranslucent,
    priority: options.priority !== undefined ? options.priority : 100,
    onReset: options.onReset,
    namespace: extInfo.namespace,
  };
};

export const useMainPages = (): IMainPage[] => {
  return useExtensionObjects<IMainPage>(registerMainPage, undefined, undefined, true);
};
