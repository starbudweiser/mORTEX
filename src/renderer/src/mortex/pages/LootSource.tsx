/**
 * Mention obligatoire quand un texte de la masterlist de LOOT s'affiche (licence CC BY-NC-SA 4.0).
 */
import React, { type FC } from "react";
import { useTranslation } from "react-i18next";

import {
  LOOT_ATTRIBUTION_URL,
  LOOT_LICENSE_URL,
} from "@/extensions/mortex_assistant/explain/types";

const open = (url: string) => (evt: React.MouseEvent) => {
  evt.preventDefault();
  window.api.shell.openUrl(url);
};

export const LootSource: FC = () => {
  const { t } = useTranslation();
  return (
    <p className="mx-lootsrc">
      <a href={LOOT_ATTRIBUTION_URL} onClick={open(LOOT_ATTRIBUTION_URL)}>
        {t("Source: LOOT masterlist")}
      </a>{" "}
      (
      <a href={LOOT_LICENSE_URL} onClick={open(LOOT_LICENSE_URL)}>
        CC BY-NC-SA 4.0
      </a>
      )
    </p>
  );
};
