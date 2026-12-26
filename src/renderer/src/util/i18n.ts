import * as fs from "node:fs";
import * as path from "node:path";

import type { TOptions, i18n, BackendModule, PostProcessorModule, Services } from "i18next";
import I18next from "i18next";
import FSBackend from "i18next-fs-backend";
import { initReactI18next } from "react-i18next";

import { isValidBcp47 } from "../bcp47";
import type { IExtension } from "../types/extensions";
import getMortexPath from "./getMortexPath";

/** @public */
export type { i18n };

/** @public */
export type TFunction = typeof I18next.t;

export const fallbackTFunc: TFunction = (str: string | string[]) => {
  if (Array.isArray(str)) return String(str[0]);
  return String(str);
};

let debugging = false;
let currentLanguage = "en";
let actualT: TFunction = fallbackTFunc;
let missingKeys: Record<string, Record<string, string>> = { common: {} };

type BackendType = "bundled" | "custom" | "extension";

type BackendOptions = {
  bundled: string;
  user: string;
  translationExts: () => IExtension[];
};

class MultiBackend implements BackendModule<BackendOptions> {
  #backendOptions: BackendOptions;
  #backendType: BackendType;
  #currentBackend: FSBackend;
  #lastReadLanguage: string;
  #services: Services;

  static type = "backend" as const;
  type: "backend" = "backend" as const;

  constructor(services: Services, backendOptions: BackendOptions) {
    this.init(services, backendOptions, {});
  }

  init: BackendModule<BackendOptions>["init"] = (services, backendOptions) => {
    this.#backendOptions = backendOptions;
    this.#services = services;
  };

  read: BackendModule["read"] = (language, namespace, callback) => {
    const { backendType, extPath } = this.#getBackendType(language);
    if (backendType === "extension" && this.#isBundled(language)) {
      this.#readMerged(language, namespace, extPath, callback);
      return;
    }
    if (
      backendType !== this.#backendType ||
      (backendType === "extension" && language !== this.#lastReadLanguage)
    ) {
      this.#currentBackend = this.initBackend(backendType, extPath);
    }

    this.#lastReadLanguage = language;
    this.#currentBackend.read(language, namespace, callback);
  };

  /**
   * mORTEX : une extension de traduction (« Traduction FR » de Nexus…) ne remplace plus les textes
   * de mORTEX dans une langue qu'il traduit déjà : elle ne complète que les clés qui lui manquent.
   */
  #readMerged(
    language: string,
    namespace: string,
    extPath: string,
    callback: Parameters<BackendModule["read"]>[2],
  ) {
    const fromPath = (basePath: string) => {
      const backend = new FSBackend();
      backend.init(this.#services, {
        loadPath: path.join(basePath, "{{lng}}", "{{ns}}.json"),
        ident: 2,
      });
      return new Promise<Record<string, unknown> | undefined>((resolve) =>
        backend.read(language, namespace, (err, data) =>
          resolve(err ? undefined : (data as Record<string, unknown>)),
        ),
      );
    };
    void Promise.all([fromPath(extPath), fromPath(this.#backendOptions.bundled)]).then(
      ([fromExtension, own]) => {
        if (fromExtension === undefined && own === undefined) {
          callback(new Error(`no ${language}/${namespace} translation`), false);
        } else {
          callback(null, { ...fromExtension, ...own });
        }
      },
    );
  }

  #isBundled(language: string): boolean {
    try {
      fs.statSync(path.join(this.#backendOptions.bundled, language));
      return true;
    } catch {
      return false;
    }
  }

  private initBackend(type: BackendType, extPath: string) {
    const res = new FSBackend();

    let basePath: string;
    if (type === "bundled") {
      basePath = this.#backendOptions.bundled;
    } else if (type === "custom") {
      basePath = this.#backendOptions.user;
    } else {
      basePath = extPath;
    }

    res.init(this.#services, {
      loadPath: path.join(basePath, "{{lng}}", "{{ns}}.json"),
      ident: 2,
    });

    this.#backendType = type;
    return res;
  }

  #getBackendType(language: string): {
    backendType: BackendType;
    extPath?: string;
  } {
    try {
      // translations from the user directory (custom installs or in-development)
      fs.statSync(path.join(this.#backendOptions.user, language));
      return { backendType: "custom" };
    } catch {
      // extension-provided
      const ext = this.#backendOptions.translationExts().find((iter: IExtension) => {
        try {
          fs.statSync(path.join(iter.path, language));
          return true;
        } catch {
          return false;
        }
      });

      if (ext !== undefined) {
        return { backendType: "extension", extPath: ext.path };
      }

      try {
        // finally, see if we have the language bundled
        fs.statSync(path.join(this.#backendOptions.bundled, language));
        return { backendType: "bundled" };
      } catch {
        return { backendType: "custom" };
      }
    }
  }
}

class HighlightPP implements PostProcessorModule {
  name: string = "HighlightPP";

  static type = "postProcessor" as const;
  type: "postProcessor" = "postProcessor" as const;

  process: PostProcessorModule["process"] = (value, key) => {
    if (value.startsWith("TT:")) {
      console.trace("duplicate translation", key, value);
    }

    return "TT:" + value.toUpperCase();
  };
}

let mortexListeners = false;

// « mORTEX », le nom de l'appli, mais pas dans un chemin ou un mot plus long (…/Vortex/, VortexStaging)
const BRAND = /(?<![/\w])Vortex(?![\w/])/g;
// … et « le mORTEX » d'un pack qui l'écrit en nom commun
const BRAND_NOUN = /(?<![/\w])[Ll]e vortex(?![\w/])/g;

/**
 * mORTEX : les textes (y compris les clés imbriquées comme « browse.modsComingSoon.description »)
 * qui nomment « Vortex » le nomment « mORTEX ». Renvoie seulement ce qui change, ou undefined.
 */
/** la mention d'origine (« À propos ») nomme le moteur de mORTEX : elle reste telle quelle */
const CREDIT = "Black Tree Gaming";

export function renameBrand(strings: Record<string, unknown>): Record<string, unknown> | undefined {
  let changed: Record<string, unknown> | undefined;
  for (const [key, value] of Object.entries(strings)) {
    let next: unknown;
    if (typeof value === "string" && !value.includes(CREDIT)) {
      const renamed = value.replace(BRAND_NOUN, "mORTEX").replace(BRAND, "mORTEX");
      next = renamed !== value ? renamed : undefined;
    } else if (value !== null && typeof value === "object") {
      next = renameBrand(value as Record<string, unknown>);
    }
    if (next !== undefined) {
      changed ??= {};
      changed[key] = next;
    }
  }
  return changed;
}

/**
 * mORTEX : ses textes intégrés (locales/<langue>/*.json) complètent la traduction active
 * sans la masquer (un pack communautaire garde la priorité), et les traductions écrites pour
 * « Vortex » servent aussi aux mêmes textes renommés en « mORTEX ».
 */
function mergeMortexStrings(i18nObj: i18n, bundled: string, lng: string) {
  try {
    const own = JSON.parse(
      fs.readFileSync(path.join(bundled, lng.split("-")[0], "common.json"), "utf8"),
    );
    i18nObj.addResourceBundle(lng, "common", own, true, false);
  } catch {
    // pas de textes intégrés pour cette langue
  }

  const data = i18nObj.store?.data?.[lng] ?? {};
  // les autres fichiers (collection, health_check…) comblent les trous d'un pack communautaire,
  // seulement dans les sections déjà chargées : en créer une empêcherait le pack de la charger
  for (const ns of Object.keys(data)) {
    if (ns === "common") continue;
    try {
      const file = path.join(bundled, lng.split("-")[0], `${ns}.json`);
      i18nObj.addResourceBundle(lng, ns, JSON.parse(fs.readFileSync(file, "utf8")), true, false);
    } catch {
      // pas de fichier intégré pour cette section
    }
  }

  for (const ns of Object.keys(data)) {
    const strings = data[ns] as Record<string, unknown>;
    const alias: Record<string, string> = {};
    for (const [key, value] of Object.entries(strings)) {
      if (typeof value === "string" && key.includes("Vortex") && !key.includes(CREDIT)) {
        const renamed = key.replace(/Vortex/g, "mORTEX");
        if (strings[renamed] === undefined) {
          alias[renamed] = value.replace(/Vortex/g, "mORTEX");
        }
      }
    }
    if (Object.keys(alias).length > 0) {
      i18nObj.addResourceBundle(lng, ns, alias, true, false);
    }
    const renamed = renameBrand(strings);
    if (renamed !== undefined) {
      i18nObj.addResourceBundle(lng, ns, renamed, true, true);
    }
  }
}

/**
 * initialize the internationalization library
 */
export async function init(
  language: string,
  translationExts: () => IExtension[],
): Promise<{ i18n: i18n; tFunc: TFunction; error?: unknown }> {
  // reset to english if the language isn't valid
  if (!isValidBcp47(language)) {
    language = "en";
  }

  currentLanguage = language;
  if (globalThis.document !== undefined) document.documentElement.lang = language;

  const i18nObj = I18next;
  if (process.env.HIGHLIGHT_I18N === "true") {
    i18nObj.use(new HighlightPP());
  }

  i18nObj.use(MultiBackend).use(initReactI18next);

  const bundledLocales = getMortexPath("locales");
  if (!mortexListeners) {
    mortexListeners = true;
    i18nObj.on("loaded", (loaded: Record<string, unknown>) => {
      Object.keys(loaded).forEach((lng) => mergeMortexStrings(i18nObj, bundledLocales, lng));
    });
    i18nObj.on("languageChanged", (lng: string) =>
      mergeMortexStrings(i18nObj, bundledLocales, lng),
    );
  }

  try {
    const tFunc = await i18nObj.init({
      // TODO: Remove for i18next version 24
      compatibilityJSON: "v3",

      lng: language,
      fallbackLng: "en",
      fallbackNS: "common",

      ns: [
        "common",
        "collection",
        "mod_management",
        "download_management",
        "profile_management",
        "nexus_integration",
        "gamemode_management",
        "extension_manager",
        "health_check",
        // the folded gamebryo plugin management extension keeps its historical namespace:
        // community translation packs ship these strings under this name
        "gamebryo-plugin-management",
        "support_bundle",
        "settings_editor",
      ],
      defaultNS: "common",

      nsSeparator: ":::",
      keySeparator: "::",

      debug: false,
      postProcess: process.env.HIGHLIGHT_I18N === "true" ? "HighlightPP" : false,

      react: {
        // afaict this is simply broken at this time. With this enabled the React.Suspense will
        // render the fallback on certain operations after the UI has been started,
        // why I don't know, and that unmounts all components in the dom but it doesn't seem to
        // fire the componentDidUnmount lifecycle functions meaning we can't stop delayed
        // operations that will then break since the component is unmounted
        useSuspense: false,
      },

      saveMissing: debugging,
      saveMissingTo: "current",

      missingKeyHandler: (_, ns, key) => {
        if (missingKeys[ns] === undefined) {
          missingKeys[ns] = {};
        }

        missingKeys[ns][key] = key;
      },

      interpolation: {
        escapeValue: false,
      },

      backend: {
        bundled: bundledLocales,
        user: path.normalize(path.join(getMortexPath("userData"), "locales")),
        translationExts,
      } satisfies BackendOptions,
    });

    mergeMortexStrings(i18nObj, bundledLocales, language);
    actualT = tFunc;
    return {
      i18n: i18nObj,
      tFunc,
    };
  } catch (err) {
    actualT = fallbackTFunc;
    return {
      i18n: i18nObj,
      tFunc: fallbackTFunc,
      error: err,
    };
  }
}

export function getCurrentLanguage() {
  return currentLanguage;
}

export function changeLanguage(lng: string, cb?: (err: Error) => void): Promise<TFunction> {
  currentLanguage = lng;
  if (globalThis.document !== undefined) document.documentElement.lang = lng;
  return I18next.changeLanguage(lng, cb);
}

export function globalT(key: string | string[], options: TOptions) {
  return actualT(key, options);
}

export function debugTranslations(enable?: boolean) {
  debugging = enable !== undefined ? enable : !debugging;
  missingKeys = { common: {} };
  init(I18next.language, () => []).catch(() => {});
}

export function getMissingTranslations() {
  return missingKeys;
}

export interface ITString {
  key: string;
  options?: TOptions;
  toString(): string;
}

export class TString implements ITString {
  private mKey: string;
  private mOptions: TOptions;

  constructor(key: string, options: TOptions, namespace: string) {
    this.mKey = key;
    this.mOptions = options ?? {};
    if (this.mOptions.ns === undefined) {
      this.mOptions.ns = namespace;
    }
  }

  public get key(): string {
    return this.mKey;
  }

  public get options(): TOptions {
    return this.mOptions;
  }

  public toString(): string {
    return this.mKey;
  }
}

export const laterT: TFunction = (
  key: string,
  optionsOrDefault?: TOptions | string,
  options?: TOptions,
): ITString => {
  if (typeof optionsOrDefault === "string") {
    return new TString(key, options, "common");
  } else {
    return new TString(key, optionsOrDefault, "common");
  }
};

/**
 * translate an input string. If key is a string or string array, this just
 * forwards the parameters to the t function.
 * If it is an ITString object, will translate using with the parameters stored
 * within
 * @param t the actual translation function to invok
 * @param key translation key, keys or ITString object
 * @param options translations options. this will take precedence over those specified at
 *                the time the ITString was created
 * @param onlyTString if set to true and the key is a string, assume it's already the translated
 *                    string and don't translate again. This is mostly for backwards compatibility
 */
export function preT(
  t: TFunction,
  key: string | string[] | ITString,
  options?: TOptions,
  onlyTString?: boolean,
) {
  if ([undefined, null].includes(key)) {
    return "";
  }
  if (typeof key === "string") {
    if (onlyTString === true) {
      return key;
    } else {
      return t(key, options);
    }
  } else if (Array.isArray(key)) {
    return t(key, options);
  } else {
    return t(key.key, { ...key.options, ...(options ?? {}) });
  }
}
