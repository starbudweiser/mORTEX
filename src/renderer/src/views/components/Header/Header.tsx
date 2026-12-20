import React, { type FC, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import { useWindowContext } from "@/contexts";
import type { IState } from "@/types/IState";
import { Button } from "@/ui/components/button/Button";
import { Icon } from "@/ui/components/icon/Icon";
import { Tooltip } from "@/ui/components/tooltip/Tooltip";
import { Typography } from "@/ui/components/typography/Typography";

import { AddModSheet } from "../../../extensions/mod_management/views/AddModSheet";
import {
  activeProfile as activeProfileSelector,
  gameProfiles as gameProfilesSelector,
  knownGames as knownGamesSelector,
} from "../../../util/selectors";
import { CommandPalette, OPEN_PALETTE_EVENT } from "../../layout/CommandPalette";
import { Notifications } from "../Spine/notifications/Notifications";
import { useSpineContext } from "../Spine/SpineContext";
import { GameSwitcher } from "./GameSwitcher";
import { PremiumIndicator } from "./premium/PremiumIndicator";
import { ProfileSection } from "./profile/ProfileSection";
import { StagingIndicator } from "./StagingIndicator";
import { VersionIndicator } from "./VersionIndicator";
import { WindowControls } from "./WindowControls";

export const Header: FC<React.PropsWithChildren<unknown>> = () => {
  const { menuIsCollapsed, setMenuIsCollapsed } = useWindowContext();
  const { t } = useTranslation();
  const { selection } = useSpineContext();
  const knownGames = useSelector(knownGamesSelector);
  const activeProfile = useSelector(activeProfileSelector);
  const gameProfiles = useSelector(gameProfilesSelector);
  const matSkin = useSelector((state: IState) => state.settings.window.matSkin === true);

  const title = useMemo(() => {
    if (selection.type === "home") {
      return t("Home");
    }
    if (selection.type === "downloads") {
      return t("Downloads");
    }
    const game = knownGames.find((g) => g.id === selection.gameId);
    return game?.name ?? t("Home");
  }, [selection, knownGames, t]);

  const handleToggleMenu = useCallback(() => {
    setMenuIsCollapsed((prev) => !prev);
  }, [setMenuIsCollapsed]);

  const profileName = useMemo(() => {
    if (selection.type !== "game" || !activeProfile) {
      return undefined;
    }
    return gameProfiles.length > 1 ? activeProfile.name : undefined;
  }, [selection, activeProfile, gameProfiles]);

  // Le sélecteur de jeu : à droite dans l'interface d'origine, en capsule à côté du nom dans Flat Mat
  const gameBlock = (
    <Typography
      brand="none"
      className="flex max-w-72 items-center gap-x-2 overflow-hidden font-medium whitespace-nowrap"
      data-tour="game"
    >
      {matSkin && (
        <span aria-hidden="true" className="mat-chip-icon">
          <Icon name="sports_esports" />
        </span>
      )}

      {selection.type === "game" ? (
        <GameSwitcher title={title} />
      ) : (
        <span className="truncate text-neutral-strong">{title}</span>
      )}

      {!!profileName && (
        <span className="shrink-9999 truncate text-neutral-subdued">{profileName}</span>
      )}
    </Typography>
  );

  return (
    <div
      className="flex h-11 shrink-0 items-center justify-between gap-x-6 pl-4.5 [-webkit-app-region:drag] has-aria-expanded:[-webkit-app-region:no-drag]"
      data-testid="window-titlebar"
    >
      <div className="flex min-w-0 flex-1 items-center gap-x-1">
        <Tooltip content={menuIsCollapsed ? t("Open menu") : t("Collapse menu")} placement="bottom">
          <Button
            appearance="weak"
            aria-label={menuIsCollapsed ? t("Open menu") : t("Collapse menu")}
            brand="neutral"
            className="[-webkit-app-region:no-drag]"
            leftIcon={menuIsCollapsed ? "left_panel_open" : "left_panel_close"}
            onClick={handleToggleMenu}
          />
        </Tooltip>

        <div className="mortex-brand" data-tour="brand">
          <span aria-hidden="true" className="mortex-logo" />
          <span className="mortex-brand-text">
            <span aria-label="mORTEX" className="mortex-wordmark font-bold tracking-wide">
              <b>m</b>ORTEX
            </span>
            <span className="mortex-brand-tagline max-xl:hidden">
              {t("The mod manager for Mac Silicon")}
            </span>
          </span>
        </div>

        {matSkin && gameBlock}
      </div>

      {matSkin && (
        <>
          <button
            className="mat-palette-field [-webkit-app-region:no-drag]"
            data-testid="palette-field"
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
          >
            <Icon name="search" />
            <span>{t("Go to…")}</span>
            <kbd>⌘K</kbd>
          </button>
          <CommandPalette />
          <AddModSheet />
        </>
      )}

      <div
        className="flex shrink-0 items-center gap-x-4 *:[-webkit-app-region:no-drag]"
        data-slot="titlebar-end"
      >
        {!matSkin && gameBlock}

        <StagingIndicator />

        <VersionIndicator />

        <PremiumIndicator />

        <div className="flex items-center gap-x-4">
          <Notifications placement="header" />

          <ProfileSection />

          {process.platform !== "darwin" && (
            <>
              <div className="h-6 w-0.5 rounded-md bg-stroke-weak" />
              <WindowControls />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
