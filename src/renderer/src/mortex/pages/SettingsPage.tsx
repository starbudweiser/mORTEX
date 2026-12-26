/**
 * La page Réglages (maquette maquettes/reglages.html, version A validée le 21/12/2026) : six
 * onglets à icône au-dessus d'une colonne centrée. Chaque réglage est une ligne mORTEX (libellé,
 * aide courte, contrôle à droite), y compris ceux qui venaient des panneaux de Vortex. Restent
 * dessinés par le moteur, sous le style mORTEX : le dossier des téléchargements et le dossier des
 * mods (leur déplacement est délicat), et les panneaux ajoutés par les extensions.
 */
import React, {
  type ComponentType,
  type FC,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { resetSuppression, showDialog } from "@/actions";
import { setSettingsPage } from "@/actions/session";
import { setMultiUser } from "@/actions/user";
import {
  setMatAccent,
  setMatBackdrop,
  setMatFx,
  setMatFxItem,
  setMatLegibleFont,
  setMatTextScale,
  setMatTheme,
  setMenubarUpdateCount,
  setZoomFactor,
} from "@/actions/window";
import { useMainContext } from "@/contexts";
import { useExtensionObjects } from "@/ExtensionProvider";
import AnalyticsSettings from "@/extensions/analytics/views/SettingsAnalytics";
import { setMacRenderSubstitution } from "@/extensions/collections/actions/settings";
import SettingsMacRender from "@/extensions/collections/views/SettingsMacRender";
import DashboardSettings from "@/extensions/dashboard/views/Settings";
import {
  setCollectionConcurrency,
  setCopyOnIFF,
  setMaxBandwidth,
  setMaxDownloads,
} from "@/extensions/download_management/actions/settings";
import DownloadSettings from "@/extensions/download_management/views/Settings";
import { setAutoEnable as setPluginAutoEnable } from "@/extensions/gamebryo_plugin_management/actions/settings";
import PluginSettings from "@/extensions/gamebryo_plugin_management/views/Settings";
import { setModRequirementsEnabled } from "@/extensions/health_check/actions/persistent";
import { isModRequirementsEnabled } from "@/extensions/health_check/selectors";
import HealthCheckSettings from "@/extensions/health_check/views/SettingsHealthCheck";
import Sandbox from "@/extensions/installer_fomod_ipc/views/Sandbox";
import { setCleanupOnDeploy } from "@/extensions/mod_management/actions/settings";
import ModWorkarounds from "@/extensions/mod_management/views/Workarounds";
import { retoursConfig } from "@/extensions/mortex_retours/config";
import { getRetours, subscribeRetours } from "@/extensions/mortex_retours/retours";
import { setAssociatedWithNXMURLs } from "@/extensions/nexus_integration/actions/settings";
import chromeAllowScheme from "@/extensions/nexus_integration/util/chromeAllowScheme";
import RecoveryWorkarounds, { selectAndRestoreBackup } from "@/extensions/recovery/Workarounds";
import {
  setAutoEnable,
  setAutoInstall,
  setAutoStart,
  setStartMinimized,
} from "@/extensions/settings_interface/actions/automation";
import {
  setDesktopNotifications,
  setForegroundDL,
  setHideTopLevelCategory,
  setLanguage,
  setPresence,
  setProfilesVisible,
  setReduceMotion,
} from "@/extensions/settings_interface/actions/interface";
import type { IBaseProps } from "@/extensions/settings_interface/SettingsInterface";
import SettingsInterface from "@/extensions/settings_interface/SettingsInterface";
import { normalizeZoom, zoomFromState } from "@/extensions/settings_interface/utils/zoom";
import { setUpdateChannel } from "@/extensions/updater/actions";
import SettingsUpdate from "@/extensions/updater/SettingsUpdate";
import { getUpdaterStatus } from "@/extensions/updater/updaterStatus";
import type { PropsCallbackTyped } from "@/types/IExtensionContext";
import { toUpdateChannel, type IState, type UpdateChannel } from "@/types/IState";
import { relaunch } from "@/util/commandLine";
import lazyRequire from "@/util/lazyRequire";
import makeReactive from "@/util/makeReactive";
import { getPreloadApi } from "@/util/preloadAccess";
import { useReduceMotion } from "@/util/reduceMotion";
import type startupSettingsT from "@/util/startupSettings";

import { nativeSettingsKey } from "../engine/nativeSettings";
import { pexInstalled, PEX_VERSION, removePex } from "../engine/pex";
import { PAPYRUS_CHANGED_EVENT } from "../engine/usePapyrus";
import { useNexusAccount } from "../engine/useShell";
import { FX_EFFECTS, useAppliedTheme } from "../fx/effects";
import { openPapyrusSheet } from "../shell/PapyrusSheet";
import { ACCENTS } from "../ui/accents";
import { I, type IconName } from "../ui/icons";
import { Button, FloatingMenu, PageHeader, Segmented, Switch } from "../ui/kit";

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

// même forme et même nom que dans la page Réglages de mORTEX : c'est le nom de la fonction
// qui désigne les réglages enregistrés par les extensions
const registerSettings = (
  _instanceGroup: undefined,
  title: string,
  component: ComponentType<React.PropsWithChildren<IBaseProps>>,
  props: PropsCallbackTyped<IBaseProps>,
  visible: () => boolean,
  priority?: number,
): ISettingsPanel => ({ title, component, props, visible, priority: priority || 100 });

/** Panneaux du moteur redessinés ici, reconnus par leur import (les autres, par nativeSettings). */
const REDRAWN: ReadonlySet<unknown> = new Set<unknown>([
  SettingsInterface,
  SettingsUpdate,
  HealthCheckSettings,
  AnalyticsSettings,
  DashboardSettings,
  DownloadSettings,
  ModWorkarounds,
  SettingsMacRender,
  Sandbox,
  PluginSettings,
  RecoveryWorkarounds,
]);

/** Réglage des conflits entre types de mods (extension mod-dependency-manager) : reconnu à sa prop. */
type ModTypeProps = { onSetModTypeConflicts?: (enable: boolean) => unknown };
const modTypeHandler = (panel: ISettingsPanel) =>
  (panel.props?.() as ModTypeProps | undefined)?.onSetModTypeConflicts;

type TabKey = "general" | "appearance" | "download" | "deploy" | "mac" | "advanced";

interface ITab {
  key: TabKey;
  icon: IconName;
  label: string;
  sub: string;
  /** titre mORTEX des panneaux d'extensions affichés à la fin de l'onglet */
  engineTitles: string[];
}

/** l'onglet mORTEX demandé ailleurs (Bilan de santé ouvre « mORTEX », par exemple) */
const FROM_MORTEX: Record<string, TabKey> = {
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
const MB = 1024 * 1024;

/* ───────── Briques ───────── */

const Row: FC<{ label: ReactNode; hint?: ReactNode; stack?: boolean; children?: ReactNode }> = ({
  label,
  hint,
  stack,
  children,
}) => (
  <div className={stack ? "mx-gr mx-stack" : "mx-gr"}>
    <div className="mx-l">
      {label}
      {hint !== undefined && hint !== "" && <small>{hint}</small>}
    </div>
    {children}
  </div>
);

const Group: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
  <>
    <div className="mx-gt">{title}</div>
    <div className="mx-grp">{children}</div>
  </>
);

/** Ligne à interrupteur : le libellé sert aussi de nom accessible. */
const SwitchRow: FC<{
  label: string;
  hint?: ReactNode;
  on: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}> = ({ label, hint, on, disabled, onChange }) => (
  <Row hint={hint} label={label}>
    <Switch disabled={disabled} label={label} on={on} onChange={onChange} />
  </Row>
);

/** Explication longue, repliée sous « En savoir plus ». */
const More: FC<{ children: ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  return (
    <div className="mx-gr mx-stack mx-more">
      <details>
        <summary>{t("Learn more")}</summary>
        <p>{children}</p>
      </details>
    </div>
  );
};

/** Prend effet au prochain lancement : bouton pour relancer tout de suite. */
const RestartRow: FC = () => {
  const { t } = useTranslation();
  return (
    <Row label={t("You need to restart mORTEX to activate this change")}>
      <Button primary onClick={() => relaunch()}>
        {t("Restart now")}
      </Button>
    </Row>
  );
};

/* ───────── Page ───────── */

export const SettingsPage: FC<{ active?: boolean; pageId?: string }> = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const tabs: ITab[] = useMemo(
    () => [
      {
        key: "general",
        icon: "gear",
        label: t("General"),
        sub: t("Start-up, mods and updates of mORTEX."),
        engineTitles: ["Vortex", "Interface"],
      },
      {
        key: "appearance",
        icon: "sliders",
        label: t("Appearance"),
        sub: t("Theme, size and language of mORTEX."),
        engineTitles: [],
      },
      {
        key: "download",
        icon: "down",
        label: t("Downloads"),
        sub: t("Where and how mORTEX downloads your mods."),
        engineTitles: ["Download"],
      },
      {
        key: "deploy",
        icon: "cube",
        label: t("Deployment"),
        sub: t("How your mods reach the game folder."),
        engineTitles: ["Mods"],
      },
      {
        key: "mac",
        icon: "flask",
        label: "Mac",
        sub: t("What only applies on a Mac."),
        engineTitles: [],
      },
      {
        key: "advanced",
        icon: "wrench",
        label: t("Advanced"),
        sub: t("Workarounds and repair options."),
        engineTitles: ["Workarounds"],
      },
    ],
    [t],
  );

  const asked = useSelector((state: IState) => state.session.base.settingsPage);
  const [tab, setTab] = useState<TabKey>(() =>
    asked !== undefined && FROM_MORTEX[asked] !== undefined ? FROM_MORTEX[asked] : "appearance",
  );
  const lastAsked = useRef(asked);
  if (asked !== lastAsked.current) {
    lastAsked.current = asked;
    if (asked !== undefined && FROM_MORTEX[asked] !== undefined) setTab(FROM_MORTEX[asked]);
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

  const body = (() => {
    switch (current.key) {
      case "general":
        return <GeneralTab />;
      case "appearance":
        return <AppearanceTab />;
      case "download":
        return <DownloadTab />;
      case "deploy":
        return <DeployTab />;
      case "mac":
        return <MacTab />;
      case "advanced":
        return <AdvancedTab />;
    }
  })();

  return (
    <div className="mx-page mx-own mx-set">
      <div className="mx-setcol">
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
      </div>
      <div className="mx-setw mx-scroll">
        <div className="mx-setcol">
          {body}
          <EnginePanels titles={current.engineTitles} />
        </div>
      </div>
    </div>
  );
};

/* ───────── Général ───────── */

const GeneralTab: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const iface = useSelector((state: IState) => state.settings.interface);
  const automation = useSelector((state: IState) => state.settings.automation);
  const reduceMotion = useReduceMotion();
  const modRequirements = useSelector(isModRequirementsEnabled);
  const suppressed = useSelector((state: IState) => state.settings.notifications.suppress);
  const hidden = Object.values(suppressed ?? {}).filter((value) => value === true).length;

  const startup = useRef(makeReactive(startupSettings));
  const [gpu, setGpu] = useState(startup.current.disableGPU !== true);
  const initialGpu = useRef(gpu);

  const loginItem = (open: boolean, minimized: boolean) =>
    getPreloadApi().app.setLoginItemSettings({
      openAtLogin: open,
      path: process.execPath,
      args: open && minimized ? ["--start-minimized"] : [],
    });

  const toggleProfiles = (on: boolean) => {
    if (on) {
      dispatch(setProfilesVisible(true));
      return;
    }
    dispatch(
      showDialog(
        "question",
        t("Disabling Profile Management"),
        {
          text: t(
            "Please be aware that toggling this only disables the interface for profiles, " +
              "meaning profiles don't get deleted and an active profile doesn't " +
              "get disabled. The last active profile for each game will still be used " +
              "(i.e. its mod selection and local savegames).",
          ),
          options: { translated: true, wrap: true },
        },
        [
          { label: "Cancel" },
          { label: "Continue", action: () => dispatch(setProfilesVisible(false)) },
        ],
      ),
    );
  };

  return (
    <>
      <Group title={t("Start-up")}>
        <SwitchRow
          label={t("Open mORTEX when you log in")}
          on={automation.start === true}
          onChange={(on) => {
            dispatch(setAutoStart(on));
            if (!on) dispatch(setStartMinimized(false));
            loginItem(on, on && automation.minimized === true);
          }}
        />
        {automation.start === true && (
          <SwitchRow
            hint={t("Without showing the window.")}
            label={t("Open in the background")}
            on={automation.minimized === true}
            onChange={(on) => {
              dispatch(setStartMinimized(on));
              loginItem(true, on);
            }}
          />
        )}
        <SwitchRow
          hint={t("A Mac alert when a long task ends while mORTEX is in the background.")}
          label={t("macOS notifications")}
          on={iface.desktopNotifications !== false}
          onChange={(on) => dispatch(setDesktopNotifications(on))}
        />
        <SwitchRow
          hint={t("After a click on “Mod Manager Download” in the browser.")}
          label={t("Bring mORTEX to the front when a download starts")}
          on={iface.foregroundDL === true}
          onChange={(on) => dispatch(setForegroundDL(on))}
        />
      </Group>

      <Group title={t("Mods")}>
        <SwitchRow
          label={t("Install mods as soon as they are downloaded")}
          on={automation.install === true}
          onChange={(on) => dispatch(setAutoInstall(on))}
        />
        <SwitchRow
          hint={t("In the open profile.")}
          label={t("Enable mods once installed")}
          on={automation.enable === true}
          onChange={(on) => dispatch(setAutoEnable(on))}
        />
        <SwitchRow
          hint={t("Several mod lists for the same game.")}
          label={t("Profiles")}
          on={iface.profilesVisible === true}
          onChange={toggleProfiles}
        />
        <SwitchRow
          hint={t("Shows a mod's category without its top-level group.")}
          label={t("Hide the top-level category")}
          on={iface.hideTopLevelCategory === true}
          onChange={(on) => dispatch(setHideTopLevelCategory(on))}
        />
        <SwitchRow
          hint={t("Warns you when a mod needs another one that is missing.")}
          label={t("Check what each mod needs")}
          on={modRequirements}
          onChange={(on) => dispatch(setModRequirementsEnabled(on))}
        />
      </Group>

      <UpdateGroup />

      <AboutGroup />

      <Group title={t("Window")}>
        <SwitchRow
          hint={t("Turns off the movements that serve no purpose.")}
          label={t("Fewer animations")}
          on={reduceMotion}
          onChange={(on) => dispatch(setReduceMotion(on))}
        />
        <SwitchRow
          hint={t("Takes effect the next time mORTEX starts.")}
          label={t("Graphics acceleration")}
          on={gpu}
          onChange={(on) => {
            startup.current.disableGPU = !on;
            setGpu(on);
          }}
        />
        {gpu !== initialGpu.current && <RestartRow />}
        <Row
          hint={
            hidden === 0
              ? t("No message is hidden.")
              : t("{{count}} hidden messages.", { count: hidden })
          }
          label={t("Hidden messages")}
        >
          <Button disabled={hidden === 0} onClick={() => dispatch(resetSuppression(null))}>
            {t("Show them all again")}
          </Button>
        </Row>
      </Group>
    </>
  );
};

/** Mises à jour : canal, état réel du programme de mise à jour, vérification à la demande. */
const AboutGroup: FC = () => {
  const { t } = useTranslation();
  const version = useSelector((state: IState) => state.app.appVersion);
  return (
    <Group title={t("About")}>
      <Row
        hint={t(
          "mORTEX is built on the Vortex engine (© Black Tree Gaming Ltd., GPL-3.0), almost entirely rewritten for the Mac.",
        )}
        label={`mORTEX ${version}`}
      />
    </Group>
  );
};

const UpdateGroup: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const active = useSelector((state: IState) => state.app.updaterActive);
  const version = useSelector((state: IState) => state.app.appVersion);
  const channel = useSelector((state: IState) => toUpdateChannel(state.settings.update.channel));
  const updater = useSelector((state: IState) => state.session.updater?.snapshot?.state);
  const [cooling, setCooling] = useState(false);

  useEffect(() => {
    if (!cooling) return undefined;
    const timer = setTimeout(() => setCooling(false), 60_000);
    return () => clearTimeout(timer);
  }, [cooling]);

  if (!active) {
    return (
      <Group title={t("Updates")}>
        <Row
          hint={t("Updates are only checked in the installed app.")}
          label={t("Version {{version}}", { version })}
        />
      </Group>
    );
  }

  const status = (() => {
    switch (updater?.type) {
      case "checking":
        return t("Checking…");
      case "available":
        return t("Version {{version}} is available.", { version: updater.version });
      case "downloading":
        return t("Downloading version {{version}}…", { version: updater.version });
      case "staged":
        return t("Version {{version}} is ready: it installs when mORTEX restarts.", {
          version: updater.version,
        });
      case "error":
        return t("The last check failed.");
      case "disabled":
        return t("Automatic checks are off.");
      default:
        return t("Up to date.");
    }
  })();
  const busy = updater?.type === "checking" || updater?.type === "downloading";

  const choose = (next: UpdateChannel) => {
    if (next === "beta") {
      dispatch(
        showDialog(
          "question",
          t("Switch to beta versions?"),
          {
            text: t(
              "Beta versions bring new features first, and sometimes new bugs. Going back to a stable version later is not always possible.",
            ),
          },
          [
            { label: "Cancel" },
            { label: "Switch to beta", action: () => dispatch(setUpdateChannel(next)) },
          ],
        ),
      );
      return;
    }
    dispatch(setUpdateChannel(next));
  };

  return (
    <Group title={t("Updates")}>
      <Row
        hint={`${t("Version {{version}}", { version })}. ${status} ${t("Nothing installs without your consent.")}`}
        label={t("Update mORTEX")}
      >
        <Segmented
          items={[
            { key: "stable", label: t("Stable") },
            { key: "beta", label: t("Beta") },
            { key: "none", label: t("Never") },
          ]}
          value={channel}
          onChange={choose}
        />
      </Row>
      <Row hint={t("Once a minute at most.")} label={t("Look for a new version now")}>
        <Button
          disabled={busy || cooling}
          onClick={() => {
            setCooling(true);
            window.api.updater.checkForUpdates(channel === "none" ? "stable" : channel, true);
            getUpdaterStatus()?.wake();
          }}
        >
          {updater?.type === "checking" ? t("Checking…") : t("Check")}
        </Button>
      </Row>
    </Group>
  );
};

/* ───────── Apparence ───────── */

const AppearanceTab: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const theme = useSelector((state: IState) => state.settings.window.matTheme ?? "dark");
  const accent = useSelector((state: IState) => state.settings.window.matAccent ?? "logo");
  const backdrop = useSelector((state: IState) => state.settings.window.matBackdrop ?? "blur");
  const fx = useSelector((state: IState) => state.settings.window.matFx === true);
  const fxOff = useSelector((state: IState) => state.settings.window.matFxOff ?? []);
  const appliedTheme = useAppliedTheme();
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
    <>
      <Group title={t("Theme")}>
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
        <Row
          hint={t("When a panel or a window opens, the rest of the app blurs slightly or darkens.")}
          label={t("Behind a panel")}
        >
          <Segmented
            items={[
              { key: "blur", label: t("Light blur") },
              { key: "dim", label: t("Dark veil") },
              { key: "none", label: t("No effect") },
            ]}
            value={backdrop}
            onChange={(key) => dispatch(setMatBackdrop(key))}
          />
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
      </Group>

      <Group title={t("Experimental effects")}>
        <SwitchRow
          hint={t(
            "Light, relief and motion in the interface. Each effect can be turned off below.",
          )}
          label={t("Experimental effects")}
          on={fx}
          onChange={(on) => dispatch(setMatFx(on))}
        />
        {FX_EFFECTS.map((item) => {
          const darkOnly = !item.light && appliedTheme === "light";
          return (
            <SwitchRow
              key={item.key}
              disabled={!fx || darkOnly}
              hint={darkOnly ? t("Dark theme only.") : t(item.hint)}
              label={t(item.label)}
              on={!darkOnly && !fxOff.includes(item.key)}
              onChange={(on) => dispatch(setMatFxItem({ key: item.key, on }))}
            />
          );
        })}
      </Group>

      <Group title={t("Size")}>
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
        <Row hint={t("Enlarges the text only, whatever the font.")} label={t("Text size")}>
          <Segmented
            items={TEXT_SIZES.map((value) => ({ key: value, label: `${value} %` }))}
            value={String(Math.round(textScale * 100))}
            onChange={(key) => dispatch(setMatTextScale(Number(key) / 100))}
          />
        </Row>
        <SwitchRow
          hint={t("Replaces the system font with Atkinson Hyperlegible Next.")}
          label={t("Very legible font")}
          on={legible}
          onChange={(on) => dispatch(setMatLegibleFont(on))}
        />
      </Group>

      <Group title={t("Menu bar")}>
        <Row
          hint={t("Closing the window keeps the app running in the menu bar.")}
          label={t("mORTEX presence")}
        >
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
        <SwitchRow
          hint={t("To the right of the icon, in the menu bar.")}
          label={t("Show the number of updates")}
          on={updateCount}
          onChange={(on) => dispatch(setMenubarUpdateCount(on))}
        />
      </Group>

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
    </>
  );
};

/* ───────── Téléchargements ───────── */

const DownloadTab: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { api } = useMainContext();
  const downloads = useSelector((state: IState) => state.settings.downloads);
  const nxm = useSelector((state: IState) => (state.settings as any).nexus?.associateNXM === true);
  const { premium } = useNexusAccount();
  const threads = premium ? (downloads.maxParallelDownloads ?? 1) : 1;
  const [bandwidth, setBandwidth] = useState(
    downloads.maxBandwidth > 0 ? String(downloads.maxBandwidth / MB) : "",
  );

  const fixChrome = () =>
    api.showDialog(
      "info",
      "Is Chrome running?",
      { text: t("Close Chrome first, otherwise the repair has no effect.") },
      [
        { label: "Cancel" },
        {
          label: "Continue",
          action: () => {
            chromeAllowScheme("nxm")
              .then((changed: boolean) =>
                api.showDialog(
                  changed ? "success" : "info",
                  changed ? "Success" : "Nothing Changed",
                  { text: changed ? "Fix was applied." : "No change was necessary." },
                  [{ label: "Close" }],
                ),
              )
              .catch((err) =>
                api.showErrorNotification("Failed to fix NXM handling in Chrome", err, {
                  allowReport: false,
                }),
              );
          },
        },
      ],
    );

  return (
    <>
      <div className="mx-gt">{t("Folder")}</div>
      <div className="mx-grp mx-engine">
        <DownloadSettings pathOnly />
      </div>

      <Group title={t("Speed")}>
        <Row
          hint={
            premium
              ? t("From 1 to 10 with Nexus Premium.")
              : t("1 without Nexus Premium, up to 10 with it.")
          }
          label={t("Downloads at the same time")}
        >
          <div className="mx-step">
            <button
              aria-label={t("Fewer")}
              disabled={!premium || threads <= 1}
              type="button"
              onClick={() => dispatch(setMaxDownloads(threads - 1))}
            >
              −
            </button>
            <b className="mx-tnum">{threads}</b>
            <button
              aria-label={t("More")}
              disabled={!premium || threads >= 10}
              type="button"
              onClick={() => dispatch(setMaxDownloads(threads + 1))}
            >
              +
            </button>
          </div>
        </Row>
        <Row hint={t("Empty: no limit.")} label={t("Limit the speed")}>
          <span className="mx-unit">
            <input
              aria-label={t("Limit the speed")}
              min={0}
              placeholder={t("Unlimited")}
              type="number"
              value={bandwidth}
              onChange={(evt) => {
                setBandwidth(evt.target.value);
                const value = parseFloat(evt.target.value);
                dispatch(setMaxBandwidth(Number.isFinite(value) && value > 0 ? value * MB : 0));
              }}
            />
            {t("MB/s")}
          </span>
        </Row>
      </Group>

      <Group title={t("Collections and files")}>
        <SwitchRow
          hint={t("Each mod installs as soon as it arrives.")}
          label={t("Install while a collection downloads")}
          on={downloads.collectionsInstallWhileDownloading === true}
          onChange={(on) => dispatch(setCollectionConcurrency(on))}
        />
        <SwitchRow
          hint={t("“Install from file” leaves the original where it is.")}
          label={t("Copy the files you add by hand")}
          on={downloads.copyOnIFF === true}
          onChange={(on) => dispatch(setCopyOnIFF(on))}
        />
      </Group>

      <Group title="Nexus Mods">
        <SwitchRow
          hint={t("Links on nexusmods.com open mORTEX.")}
          label={t("“Mod Manager Download” buttons")}
          on={nxm}
          onChange={(on) => dispatch(setAssociatedWithNXMURLs(on))}
        />
        <Row hint={t("Only once, if Chrome does not open the links.")} label={t("Links in Chrome")}>
          <Button onClick={fixChrome}>{t("Repair")}</Button>
        </Row>
      </Group>
    </>
  );
};

/* ───────── Déploiement ───────── */

const DeployTab: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const all = useExtensionObjects<ISettingsPanel>(registerSettings);
  const cleanup = useSelector((state: IState) => state.settings.mods.cleanupOnDeploy === true);
  const pluginsAutoEnable = useSelector(
    (state: IState) => (state.settings as any).plugins?.autoEnable === true,
  );
  const deployment = all.find((panel) => nativeSettingsKey(panel.component) === "deployment");
  const modTypePanel = all.find((panel) => modTypeHandler(panel) !== undefined);
  const modTypeConflicts = useSelector(
    (state: IState) => (state.settings as any).workarounds?.modTypeConflictsEnabled !== false,
  );
  const gameOpen = deployment !== undefined && deployment.visible();
  const DeploymentPanel = deployment?.component;
  const startup = useRef(makeReactive(startupSettings));

  return (
    <>
      <div className="mx-gt">{t("Open game")}</div>
      {gameOpen && DeploymentPanel !== undefined ? (
        <div className="mx-grp mx-engine">
          <DeploymentPanel
            {...(deployment.props?.() ?? {})}
            changeStartup={() => undefined}
            startup={startup.current}
          />
        </div>
      ) : (
        <div className="mx-grp">
          <Row label={t("Open a game to choose how its mods are deployed.")} />
        </div>
      )}

      <Group title={t("During deployment")}>
        <SwitchRow
          hint={t("Only useful if a game or a tool complains about them. A little slower.")}
          label={t("Remove empty folders")}
          on={cleanup}
          onChange={(on) => dispatch(setCleanupOnDeploy(on))}
        />
        <SwitchRow
          hint={t(
            "A plugin put in the game folder outside mORTEX, from the Creation Kit for example.",
          )}
          label={t("Enable plugins added by hand")}
          on={pluginsAutoEnable}
          onChange={(on) => dispatch(setPluginAutoEnable(on))}
        />
        {modTypePanel !== undefined && (
          <>
            <SwitchRow
              hint={t("Changing it purges your mods first.")}
              label={t("Detect conflicts between mod types")}
              on={modTypeConflicts}
              onChange={(on) => void modTypeHandler(modTypePanel)?.(on)}
            />
            <div className="mx-gr mx-stack mx-noterow">
              <div className="mx-note">
                {modTypeConflicts
                  ? t(
                      "Turning it off brings back the External Changes window at every deployment, and some files stay in the wrong place.",
                    )
                  : t("Detection is off: conflicts between mod types have to be solved by hand.")}
              </div>
            </div>
          </>
        )}
      </Group>
    </>
  );
};

/* ───────── Mac ───────── */

const MacTab: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const substitute = useSelector(
    (state: IState) => (state.settings as any).collections?.macRenderSubstitution !== false,
  );
  return (
    <Group title={t("Shaders")}>
      <SwitchRow
        hint={t("For the collections you add from now on.")}
        label={t("Replace Community Shaders with Bottled Shaders")}
        on={substitute}
        onChange={(on) => dispatch(setMacRenderSubstitution(on))}
      />
      <More>
        {t(
          "Collections made for Windows bring Community Shaders, which does not work with CrossOver. mORTEX installs Bottled Shaders instead and shows you what it leaves out before installing.",
        )}
      </More>
    </Group>
  );
};

/* ───────── Avancé ───────── */

/** pex, l'outil facultatif qui relit les scripts Papyrus : état et retrait. */
const PexGroup: FC = () => {
  const { t } = useTranslation();
  const [installed, setInstalled] = useState(pexInstalled());
  useEffect(() => {
    const update = () => setInstalled(pexInstalled());
    window.addEventListener(PAPYRUS_CHANGED_EVENT, update);
    return () => window.removeEventListener(PAPYRUS_CHANGED_EVENT, update);
  }, []);
  return (
    <Group title={t("Tools")}>
      <Row
        hint={
          installed
            ? t(
                "Version {{version}}, by cecell (GPL-3.0). Reads your mods' Papyrus scripts, read-only.",
                {
                  version: PEX_VERSION,
                },
              )
            : t("Not installed. mORTEX offers to download it from Home › Before you play.")
        }
        label={t("pex (Papyrus scripts)")}
      >
        <div className="mx-rowbtns">
          {installed ? (
            <Button
              danger
              onClick={() =>
                void removePex().then(() => window.dispatchEvent(new Event(PAPYRUS_CHANGED_EVENT)))
              }
            >
              {t("Remove")}
            </Button>
          ) : (
            <Button onClick={openPapyrusSheet}>{t("Install…")}</Button>
          )}
        </div>
      </Row>
    </Group>
  );
};

const AdvancedTab: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { api } = useMainContext();
  const all = useExtensionObjects<ISettingsPanel>(registerSettings);
  const multiUser = useSelector((state: IState) => state.user.multiUser === true);
  const initialMultiUser = useRef(multiUser);
  const recovery = all.find((panel) => panel.component === RecoveryWorkarounds);
  const backup = (recovery?.props?.() as { onCreateManualBackup?: () => void } | undefined)
    ?.onCreateManualBackup;

  return (
    <>
      <Group title={t("Database")}>
        <Row
          hint={t("mORTEX keeps three: at start-up, every hour, and one you make by hand.")}
          label={t("Copy of the database")}
        >
          <div className="mx-rowbtns">
            <Button disabled={backup === undefined} onClick={() => backup?.()}>
              {t("Make a copy")}
            </Button>
            <Button danger onClick={() => void selectAndRestoreBackup(api, t)}>
              {t("Restore…")}
            </Button>
          </div>
        </Row>
        <More>
          {t(
            "The database holds your settings and what mORTEX knows about your mods. Restoring an old copy can leave it out of step with the files on disk: keep it for emergencies, it is not an undo.",
          )}
        </More>
      </Group>

      <PexGroup />

      <Group title={t("Accounts")}>
        <Row
          hint={t("Mods and settings shared by every user of this Mac. mORTEX has to restart.")}
          label={t("Data shared between Mac accounts")}
        >
          <Segmented
            items={[
              { key: "off", label: t("Per account") },
              { key: "on", label: t("Shared") },
            ]}
            value={multiUser ? "on" : "off"}
            onChange={(key) => dispatch(setMultiUser(key === "on"))}
          />
        </Row>
        {multiUser !== initialMultiUser.current && <RestartRow />}
      </Group>

      <FeedbackGroup />
    </>
  );
};

/** Interrupteur du module de retours : l'état est gardé par le module lui-même (pas dans Redux). */
const FeedbackGroup: FC = () => {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  useEffect(() => subscribeRetours(refresh), []);
  const { t } = useTranslation();
  const mod = getRetours();
  if (mod === undefined || !retoursConfig.enabled) {
    return null;
  }
  const label = mod.texte("reglage_libelle");
  return (
    <Group title={t("Reports and ideas")}>
      <SwitchRow
        hint={mod.texte("reglage_aide")}
        label={label}
        on={mod.estActif()}
        onChange={(on) => void mod.activer(on)}
      />
    </Group>
  );
};

/* ───────── Panneaux des extensions ───────── */

/** Réglages que la page ne redessine pas (serveurs d'informations, extensions de jeux, outils) : dessinés par le moteur, sous le style mORTEX. */
const EnginePanels: FC<{ titles: string[] }> = ({ titles }) => {
  const { t } = useTranslation();
  const all = useExtensionObjects<ISettingsPanel>(registerSettings);
  const startupRef = useRef(makeReactive(startupSettings));
  const changeStartup = useCallback((key: string, value: unknown) => {
    startupRef.current[key] = value;
  }, []);

  const panels = all
    .filter((panel) => titles.includes(panel.title))
    .filter((panel) => !REDRAWN.has(panel.component))
    .filter((panel) => nativeSettingsKey(panel.component) === undefined)
    .filter((panel) => modTypeHandler(panel) === undefined)
    .filter((panel) => panel.visible === undefined || panel.visible())
    .sort((lhs, rhs) => lhs.priority - rhs.priority);

  if (panels.length === 0) {
    return null;
  }
  return (
    <>
      <div className="mx-gt">{t("Other settings")}</div>
      {panels.map((panel, idx) => {
        const Panel = panel.component;
        const props = panel.props ? panel.props() : {};
        return (
          <div key={`${panel.title}-${idx}`} className="mx-grp mx-engine">
            <Panel {...props} changeStartup={changeStartup} startup={startupRef.current} />
          </div>
        );
      })}
    </>
  );
};

export default SettingsPage;
