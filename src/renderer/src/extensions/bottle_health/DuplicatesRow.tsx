/**
 * mORTEX (macOS) : ligne « Doublons » de la carte de santé de Vortex. La logique (analyse, clones
 * APFS) est dans useDuplicates, partagée avec l'Accueil de la nouvelle interface.
 */
import React from "react";
import { useTranslation } from "react-i18next";

import type { IExtensionApi } from "@/types/IExtensionContext";
import { Button } from "@/ui/components/button/Button";
import { Icon } from "@/ui/components/icon/Icon";
import { Typography } from "@/ui/components/typography/Typography";

import { formatSize, useDuplicates } from "./useDuplicates";

export { formatSize };

export function DuplicatesRow({ api }: { api: IExtensionApi }) {
  const { t } = useTranslation(["common"]);
  const { staging, found, busy, recoverable, analyze, reclaim } = useDuplicates(api);

  if (staging === undefined) return null;

  return (
    <div className="contents" data-testid="bottle-health-duplicates">
      <Icon
        className={`shrink-0 ${recoverable ? "!text-warning-strong" : "!text-neutral-subdued"}`}
        name={recoverable ? "content_copy" : "info"}
        size="sm"
      />
      <Typography appearance="moderate" typographyType="body-sm">
        {t("Duplicate files")}
      </Typography>
      {found === undefined ? (
        // pas encore analysé : le bouton prend la place de la valeur
        <Button
          appearance="moderate"
          brand="neutral"
          className="justify-self-start"
          isLoading={busy}
          leftIcon="search"
          size="sm"
          title={t("Not analyzed")}
          onClick={analyze}
        >
          {t("Analyze")}
        </Button>
      ) : recoverable ? (
        <Button
          className="max-w-full justify-self-start"
          isLoading={busy}
          leftIcon="compress"
          size="sm"
          onClick={reclaim}
        >
          {t("{{size}} to reclaim ({{count, number}} files)", {
            size: formatSize(found.savings, t),
            count: found.files,
          })}
        </Button>
      ) : (
        // aucun doublon : le bouton garde la même place et relance l'analyse
        <Button
          appearance="moderate"
          brand="neutral"
          className="justify-self-start"
          isLoading={busy}
          leftIcon="check"
          size="sm"
          title={t("Analyze")}
          onClick={analyze}
        >
          {t("None")}
        </Button>
      )}
      <span />
    </div>
  );
}
