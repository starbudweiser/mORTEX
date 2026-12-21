import React, { type FC, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { setOpenMainPage } from "@/actions/session";
import { useMainContext } from "@/contexts";
import { AddModSheet } from "@/extensions/mod_management/views/AddModSheet";
import {
  clearOAuthCredentials,
  setUserAPIKey,
} from "@/extensions/nexus_integration/actions/account";
import { NEXUS_BASE_URL } from "@/extensions/nexus_integration/constants";
import { scheduleMembershipRefresh } from "@/extensions/nexus_integration/membership";
import type { IState } from "@/types/IState";
import { userInfo as userInfoSelector } from "@/util/selectors";
import { Notifications } from "@/views/components/Spine/notifications/Notifications";
import { CommandPalette, OPEN_PALETTE_EVENT } from "@/views/layout/CommandPalette";

import { useDeployment, useNavigation, useNexusAccount, usePlay } from "../engine/useShell";
import { I } from "../ui/icons";
/**
 * Bandeau de la maquette (« band ») : feux du Mac, nom, jeu, « Aller à… ⌘K », compte Nexus,
 * notifications, compte, JOUER. Le bandeau déplace la fenêtre, sauf ses contrôles.
 */
import { openAgentsSheet } from "./AgentsSheet";

/** Ferme un menu au clic dehors ou sur Échap. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const onDown = (evt: MouseEvent) => {
      if (!ref.current?.contains(evt.target as Node)) close();
    };
    const onKey = (evt: KeyboardEvent) => {
      if (evt.key === "Escape") close();
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

const GameChip: FC = () => {
  const { t } = useTranslation();
  const nav = useNavigation();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));

  return (
    <div ref={ref} className="mx-menuhost">
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        className="mx-chip"
        data-tour="game-chip"
        type="button"
        onClick={() => setOpen((v) => !v)}
      >
        <I name="pad" />
        {nav.activeGame?.name ?? t("No game")}
        {nav.profileName !== undefined && <small>{nav.profileName.toUpperCase()}</small>}
        <I name="chev" />
      </button>
      {open && (
        <div className="mx-pop mx-flo" role="menu">
          {nav.games.map((game) => (
            <button
              key={game.id}
              aria-checked={game.id === nav.activeGame?.id}
              className="mx-popit"
              role="menuitemradio"
              type="button"
              onClick={() => {
                setOpen(false);
                if (game.id !== nav.activeGame?.id) nav.switchGame(game.id);
              }}
            >
              <span className="mx-popck">
                {game.id === nav.activeGame?.id && <I name="check" />}
              </span>
              {game.name}
            </button>
          ))}
          <div className="mx-popsep" />
          <button
            className="mx-popit"
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              nav.openGlobalPage("Games");
            }}
          >
            <span className="mx-popck">
              <I name="plus" />
            </span>
            {t("Manage games")}
          </button>
        </div>
      )}
    </div>
  );
};

/** Pastille ronde du compte : initiale, menu du compte Nexus. */
const Avatar: FC = () => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const dispatch = useDispatch();
  const account = useNexusAccount();
  const userInfo = useSelector(userInfoSelector);
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const initial = (userInfo?.name ?? "").trim().charAt(0).toUpperCase() || "?";

  const items: Array<{ label: string; run: () => void }> = account.loggedIn
    ? [
        ...(userInfo
          ? [
              {
                label: t("View profile on web"),
                run: () => window.api.shell.openUrl(`${NEXUS_BASE_URL}/users/${userInfo.userId}`),
              },
            ]
          : []),
        {
          label: t("Settings"),
          run: () => dispatch(setOpenMainPage("application_settings", false)),
        },
        { label: t("Connect an AI agent…"), run: openAgentsSheet },
        { label: t("Refresh user info"), run: () => scheduleMembershipRefresh(api) },
        {
          label: t("Logout"),
          run: () => {
            dispatch(setUserAPIKey(undefined));
            dispatch(clearOAuthCredentials(null));
          },
        },
      ]
    : [{ label: t("Log in"), run: () => api.events.emit("request-nexus-login", () => null) }];

  return (
    <div ref={ref} className="mx-menuhost">
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={userInfo?.name ?? t("Account")}
        className="mx-avatar"
        data-tour="account"
        type="button"
        onClick={() => setOpen((v) => !v)}
      >
        {initial}
      </button>
      {open && (
        <div className="mx-pop mx-pop-end mx-flo" role="menu">
          {items.map((item) => (
            <button
              key={item.label}
              className="mx-popit"
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false);
                item.run();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const Play: FC = () => {
  const { t } = useTranslation();
  const play = usePlay();
  const deploy = useDeployment();
  // un changement qui attend se déploie d'ici, même en déploiement automatique : retirer une
  // collection, par exemple, ne le déclenche pas
  const showDeploy = deploy.isDeploying || deploy.isPurged || deploy.needToDeploy;
  return (
    <>
      {showDeploy && (
        <button
          className="mx-btn mx-pri mx-sm"
          disabled={deploy.isDeploying}
          type="button"
          onClick={() => deploy.deploy()}
        >
          {deploy.isDeploying
            ? t("Deploying… {{percent}} %", { percent: Math.round(deploy.deployProgress ?? 0) })
            : t("Deploy")}
        </button>
      )}
      <button
        className="mx-play"
        data-tour="launch"
        disabled={!play.canPlay}
        title={play.gameName ? t("Play {{game}}", { game: play.gameName }) : undefined}
        type="button"
        onClick={() => play.play()}
      >
        <I fill name="play" />
        {play.running ? t("RUNNING") : t("PLAY")}
      </button>
    </>
  );
};

export const Titlebar: FC = () => {
  const { t } = useTranslation();
  const account = useNexusAccount();
  const version = useSelector((state: IState) => state.app.appVersion ?? "");

  return (
    <div className="mx-band mx-own">
      {/* les feux tricolores du Mac se dessinent ici */}
      <div aria-hidden="true" className="mx-lights" />
      <div className="mx-brand" data-tour="brand">
        <span aria-label="mORTEX" className="mortex-wordmark" role="img" />
        {version !== "" && <span className="mx-ver mx-tnum">{version}</span>}
      </div>
      <GameChip />
      <div className="mx-sp" />
      <button
        className="mx-field mx-goto"
        data-tour="palette"
        type="button"
        onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
      >
        <I name="search" />
        {t("Go to…")}
        <kbd>⌘K</kbd>
      </button>
      <div className="mx-sp" />
      <span className="mx-prem">
        <i style={account.loggedIn ? undefined : { background: "var(--muted)" }} />
        {!account.loggedIn
          ? t("Not signed in")
          : account.premium
            ? t("Nexus Premium")
            : t("Nexus Mods")}
      </span>
      <div className="mx-bell">
        <Notifications placement="header" />
      </div>
      <Avatar />
      <Play />
      <CommandPalette />
      <AddModSheet />
    </div>
  );
};
