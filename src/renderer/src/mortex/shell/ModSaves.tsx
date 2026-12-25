/**
 * Écran « W2 » de la maquette des sauvegardes : dans la fiche d'un mod, « Utilisé par votre
 * partie » et les sauvegardes qui en dépendent. Rien ne s'affiche si la partie ne l'utilise pas.
 */
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { useMainContext } from "@/contexts";

import { type IModUsage, modUsage, subscribeSaveIndex } from "../engine/saves/saveIndex";
import { Pill } from "../ui/kit";
import { UsageBox } from "./SaveGuardLayer";

export const ModSaves: FC<{ modId: string }> = ({ modId }) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const [usage, setUsage] = useState<IModUsage | undefined>(undefined);

  useEffect(() => {
    let live = true;
    const check = () =>
      void modUsage(api, modId).then(
        (u) => live && setUsage(u),
        () => live && setUsage(undefined),
      );
    // relu quand l'index change (fin de lecture, nouvelle sauvegarde)
    let reading: boolean | undefined;
    const stop = subscribeSaveIndex((idx) => {
      if (reading === true && !idx.reading) check();
      reading = idx.reading;
    });
    check();
    return () => {
      live = false;
      stop();
    };
  }, [api, modId]);

  if (usage === undefined) return null;
  return (
    <section className="mx-own mx-modsaves">
      <Pill icon="lock" kind="upd">
        {t("Used by your game")}
      </Pill>
      <h6>{t("Savegames that depend on it")}</h6>
      <UsageBox t={t} usage={usage} />
    </section>
  );
};
