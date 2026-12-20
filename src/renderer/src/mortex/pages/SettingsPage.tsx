/**
 * La page Réglages, au balisage de la maquette validée (gabarit « setPage ») : six onglets à
 * icône, et l'onglet Apparence dessiné tel quel (thème, langue, taille de l'interface, police
 * très lisible, taille du texte, présence dans le Dock ou la barre de menus). Les autres
 * onglets n'ont pas encore de maquette : ils montrent les réglages du moteur Vortex qui leur
 * correspondent, rangés par sujet.
 */
import React, {
  type ComponentType,
  type FC,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { setSettingsPage } from "@/actions/session";
import {
  setMatLegibleFont,
  setMatTextScale,
  setMatAccent,
  setMatTheme,
  setMenubarUpdateCount,
  setZoomFactor,
} from "@/actions/window";
import { useExtensionObjects } from "@/ExtensionProvider";
import SettingsMacRender from "@/extensions/collections/views/SettingsMacRender";
import { retoursConfig } from "@/extensions/mortex_retours/config";
import { getRetours, subscribeRetours } from "@/extensions/mortex_retours/retours";
import { setLanguage, setPresence } from "@/extensions/settings_interface/actions/interface";
import type { IBaseProps } from "@/extensions/settings_interface/SettingsInterface";
import { normalizeZoom, zoomFromState } from "@/extensions/settings_interface/utils/zoom";
import type { PropsCallbackTyped } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import lazyRequire from "@/util/lazyRequire";
import makeReactive from "@/util/makeReactive";
import type startupSettingsT from "@/util/startupSettings";

import { ACCENTS } from "../ui/accents";
import { I, type IconName } from "../ui/icons";
import { FloatingMenu, PageHeader, Segmented, Switch } from "../ui/kit";

const startupSettings = lazyRequire<typeof startupSettingsT>(
  () => require("@/util/startupSettings"),
  "default",
);

interface ISettingsPanel {
  title: string;
  component: ComponentType<React.PropsWithChildren<IBaseProps>>;
  props: PropsCallbackTyped<IBaseProps>;
  visible: () => boolean;
  priority: number;
}

// même forme et même nom que dans la page Réglages de Vortex : c'est le nom de la fonction
// qui désigne les réglages enregistrés par les extensions
const registerSettings = (
  _instanceGroup: undefined,
  title: string,
  component: ComponentType<React.PropsWithChildren<IBaseProps>>,
  props: PropsCallbackTyped<IBaseProps>,
  visible: () => boolean,
  priority?: number,
): ISettingsPanel => ({ title, component, props, visible, priority: priority || 100 });

type TabKey = "general" | "appearance" | "download" | "deploy" | "mac" | "advanced";

interface ITab {
  key: TabKey;
  icon: IconName;
  label: string;
  sub: string;
  /** réglages du moteur rangés dans cet onglet : par titre Vortex, ou par composant */
  accepts?: (panel: ISettingsPanel) => boolean;
}

/** l'onglet Vortex demandé ailleurs (Bilan de santé ouvre « Vortex », par exemple) */
const FROM_VORTEX: Record<string, TabKey> = {
  Vortex: "general",
  Interface: "general",
  Download: "download",
  Mods: "deploy",
  Workarounds: "advanced",
};

const LANGUAGES: Array<{ code: string; name: string }> = [
  { code: "fr", name: "Français" },
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
  { code: "it", name: "Italiano" },
];

const ZOOMS = ["90", "100", "115", "130", "150"] as const;
const TEXT_SIZES = ["100", "115", "130", "150"] as const;

const Row: FC<{ label: string; hint?: string; children: React.ReactNode }> = ({
  label,
  hint,
  children,
}) => (
  <div className="mx-gr">
    <div className="mx-l">
      {label}
      {hint !== undefined && <small>{hint}</small>}
    </div>
    {children}
  </div>
);

/** Interrupteur du module de retours : l'état est gardé par le module lui-même (pas dans Redux). */
const FeedbackGroup: FC = () => {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  useEffect(() => subscribeRetours(refresh), []);
  const mod = getRetours();
  if (mod === undefined || !retoursConfig.enabled) {
    return null;
  }
  const label = mod.texte("reglage_libelle");
  return (
    <div className="mx-grp">
      <Row hint={mod.texte("reglage_aide")} label={label}>
        <Switch label={label} on={mod.estActif()} onChange={(on) => void mod.activer(on)} />
      </Row>
    </div>
  );
};

export const SettingsPage: FC<{ active?: boolean; pageId?: string }> = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const tabs: ITab[] = useMemo(
    () => [
      {
        key: "general",
        icon: "gear",
        label: t("General"),
        sub: t("Start-up, notifications and updates of mORTEX."),
        accepts: (panel) => panel.title === "Vortex" || panel.title === "Interface",
      },
      {
        key: "appearance",
        icon: "sliders",
        label: t("Appearance"),
        sub: t("Appearance and language of mORTEX."),
      },
      {
        key: "download",
        icon: "down",
        label: t("Downloads"),
        sub: t("Where and how mORTEX downloads your mods."),
        accepts: (panel) => panel.title === "Download",
      },
      {
        key: "deploy",
        icon: "cube",
        label: t("Deployment"),
        sub: t("How your mods reach the game folder."),
        accepts: (panel) => panel.title === "Mods" && panel.component !== SettingsMacRender,
      },
      {
        key: "mac",
        icon: "flask",
        label: "Mac",
        sub: t("What only applies on a Mac."),
        accepts: (panel) => panel.component === SettingsMacRender,
      },
      {
        key: "advanced",
        icon: "wrench",
        label: t("Advanced"),
        sub: t("Workarounds and repair options."),
        accepts: (panel) => panel.title === "Workarounds",
      },
    ],
    [t],
  );

  const asked = useSelector((state: IState) => state.session.base.settingsPage);
  const [tab, setTab] = useState<TabKey>(() =>
    asked !== undefined && FROM_VORTEX[asked] !== undefined ? FROM_VORTEX[asked] : "appearance",
  );
  const lastAsked = useRef(asked);
  if (asked !== lastAsked.current) {
    lastAsked.current = asked;
    if (asked !== undefined && FROM_VORTEX[asked] !== undefined) setTab(FROM_VORTEX[asked]);
  }
  const current = tabs.find((item) => item.key === tab) ?? tabs[1];

  const selectTab = useCallback(
    (key: TabKey) => {
      setTab(key);
      dispatch(setSettingsPage(`mortex:${key}`));
      lastAsked.current = `mortex:${key}`;
    },
    [dispatch],
  );

  return (
    <div className="mx-page mx-own">
      <PageHeader sub={current.sub} title={t("Settings")} />
      <div className="mx-tabs" role="tablist">
        {tabs.map((item) => (
          <button
            key={item.key}
            aria-selected={item.key === tab}
            className={`mx-tab${item.key === tab ? " mx-on" : ""}`}
            role="tab"
            type="button"
            onClick={() => selectTab(item.key)}
          >
            <I name={item.icon} />
            {item.label}
          </button>
        ))}
      </div>
      {current.key === "appearance" ? (
        <AppearanceTab />
      ) : (
        <>
          <EngineTab accepts={current.accepts ?? (() => false)} />
          {current.key === "advanced" && <FeedbackGroup />}
        </>
      )}
    </div>
  );
};

const AppearanceTab: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const theme = useSelector((state: IState) => state.settings.window.matTheme ?? "dark");
  const accent = useSelector((state: IState) => state.settings.window.matAccent ?? "logo");
  const language = useSelector((state: IState) => state.settings.interface.language);
  const zoom = useSelector(zoomFromState);
  const legible = useSelector((state: IState) => state.settings.window.matLegibleFont === true);
  const textScale = useSelector((state: IState) => state.settings.window.matTextScale ?? 1);
  const presence = useSelector(
    (state: IState) => state.settings.interface.presence ?? "menubar",
  ) as "dock" | "menubar" | "both";
  const updateCount = useSelector(
    (state: IState) => state.settings.window.menubarUpdateCount !== false,
  );

  const [languageMenu, setLanguageMenu] = useState<{ x: number; y: number }>();
  const languageName = LANGUAGES.find((item) => item.code === language)?.name ?? language;

  return (
    <div className="mx-setw mx-scroll">
      <div className="mx-gt">{t("Theme")}</div>
      <div className="mx-grp">
        <Row hint={t("Dark is offered by default.")} label={t("Appearance")}>
          <Segmented
            items={[
              { key: "light", label: t("Light appearance") },
              { key: "dark", label: t("Dark appearance") },
              { key: "auto", label: t("Automatic appearance") },
            ]}
            value={theme}
            onChange={(key) => dispatch(setMatTheme(key))}
          />
        </Row>
        <Row hint={t("Main buttons, selection and links.")} label={t("Accent colour")}>
          <div aria-label={t("Accent colour")} className="mx-swatches" role="radiogroup">
            {ACCENTS.map((item) => (
              <button
                aria-checked={accent === item.key}
                aria-label={t(item.label)}
                className={accent === item.key ? "mx-swatch mx-on" : "mx-swatch"}
                key={item.key}
                role="radio"
                style={{ background: item.fill }}
                title={t(item.label)}
                type="button"
                onClick={() => dispatch(setMatAccent(item.key))}
              />
            ))}
          </div>
        </Row>
        <Row label={t("Language")}>
          <button
            className="mx-chip"
            type="button"
            onClick={(evt) => {
              const box = evt.currentTarget.getBoundingClientRect();
              setLanguageMenu({ x: box.right, y: box.bottom + 4 });
            }}
          >
            {languageName}
            <I name="chev" />
          </button>
        </Row>
      </div>

      <div className="mx-gt">{t("Size")}</div>
      <div className="mx-grp">
        <Row
          hint={t("⌘ + and ⌘ − to change it, ⌘ 0 to go back to 100 %.")}
          label={t("Interface size")}
        >
          <Segmented
            items={ZOOMS.map((value) => ({ key: value, label: `${value} %` }))}
            value={String(Math.round(zoom * 100))}
            onChange={(key) => dispatch(setZoomFactor(normalizeZoom(Number(key) / 100)))}
          />
        </Row>
        <Row
          hint={t("Replaces the system font with Atkinson Hyperlegible Next.")}
          label={t("Very legible font")}
        >
          <Switch
            label={t("Very legible font")}
            on={legible}
            onChange={(on) => dispatch(setMatLegibleFont(on))}
          />
        </Row>
        <Row hint={t("Enlarges the text only, whatever the font.")} label={t("Text size")}>
          <Segmented
            items={TEXT_SIZES.map((value) => ({ key: value, label: `${value} %` }))}
            value={String(Math.round(textScale * 100))}
            onChange={(key) => dispatch(setMatTextScale(Number(key) / 100))}
          />
        </Row>
      </div>

      <div className="mx-gt">{t("Menu bar")}</div>
      <div className="mx-grp">
        <Row hint={t("In the Dock, the menu bar or both.")} label={t("mORTEX presence")}>
          <Segmented
            items={[
              { key: "dock", label: t("Dock") },
              { key: "menubar", label: t("Menu bar") },
              { key: "both", label: t("Dock and menu bar both") },
            ]}
            value={presence}
            onChange={(key) => dispatch(setPresence(key))}
          />
        </Row>
        <Row
          hint={t("To the right of the icon, in the menu bar.")}
          label={t("Show the number of updates")}
        >
          <Switch
            label={t("Show the number of updates")}
            on={updateCount}
            onChange={(on) => dispatch(setMenubarUpdateCount(on))}
          />
        </Row>
      </div>

      {languageMenu !== undefined && (
        <FloatingMenu
          at={{ ...languageMenu, alignRight: true }}
          items={LANGUAGES.map((item) => ({
            label: item.name,
            icon: item.code === language ? "check" : undefined,
            onSelect: () => dispatch(setLanguage(item.code)),
          }))}
          onClose={() => setLanguageMenu(undefined)}
        />
      )}
    </div>
  );
};

/** Les réglages du moteur rangés dans un onglet, affichés tels que Vortex les dessine. */
const EngineTab: FC<{ accepts: (panel: ISettingsPanel) => boolean }> = ({ accepts }) => {
  const { t } = useTranslation();
  const all = useExtensionObjects<ISettingsPanel>(registerSettings);
  const modern = useSelector((state: IState) => state.settings.window.useModernLayout);
  const startupRef = useRef(makeReactive(startupSettings));
  const changeStartup = useCallback((key: string, value: unknown) => {
    startupRef.current[key] = value;
  }, []);

  const panels = all
    // comme Vortex : les réglages propres à un jeu vont dans « Réglages du jeu »
    .filter((panel) => !modern || panel.visible === undefined)
    .filter((panel) => panel.visible === undefined || panel.visible())
    .filter(accepts)
    .sort((lhs, rhs) => lhs.priority - rhs.priority);

  return (
    <div className="mx-setw mx-scroll mx-vortex-settings">
      {panels.length === 0 ? (
        <div className="mx-grp">
          <Row label={t("Nothing to configure.")}>{null}</Row>
        </div>
      ) : (
        panels.map((panel, idx) => {
          const Panel = panel.component;
          const props = panel.props ? panel.props() : {};
          return (
            <div key={`${panel.title}-${idx}`} className="mx-grp mx-vortex-panel">
              <Panel {...props} changeStartup={changeStartup} startup={startupRef.current} />
            </div>
          );
        })
      )}
    </div>
  );
};

export default SettingsPage;
