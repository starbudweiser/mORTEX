/**
 * Feuille « Résoudre les conflits » (écran « fix » de la maquette) : un problème par carte,
 * une solution choisie pour chacun, rien ne change avant « Appliquer », et un seul ⌘Z
 * défait l'ensemble. Problèmes traités : maître manquant ou désactivé, incompatibilité
 * signalée par LOOT, erreur de LOOT, nettoyage conseillé.
 */
import React, { type FC, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import {
  buildFixes,
  type IFix,
  type IResolveActions,
  mastersToLookUp,
  type Undo,
} from "../engine/fixes";
import type { IModProvider } from "../engine/useModProvider";
import type { IPluginRow } from "../engine/usePlugins";
import { numberWord } from "../ui/format";
import { Button, Pill, Segmented } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";
import { LootSource } from "./LootSource";
import { usePageActive } from "./withMortexPage";

export type { IResolveActions } from "../engine/fixes";

export const ResolveSheet: FC<{
  rows: IPluginRow[];
  allRows: IPluginRow[];
  actions: IResolveActions;
  onClose: () => void;
  onDone: (undo: Undo, applied: number) => void;
}> = ({ rows, allRows, actions, onClose, onDone }) => {
  const { t } = useTranslation();
  const pageActive = usePageActive();
  const [providers, setProviders] = useState<Record<string, IModProvider | null>>({});
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  // pour chaque maître absent de la liste des plugins : un mod installé le fournit-il ?
  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      mastersToLookUp(rows, allRows).map(
        async (m) => [m, (await actions.findProvider(m)) ?? null] as const,
      ),
    ).then((pairs) => {
      if (!cancelled) setProviders(Object.fromEntries(pairs));
    });
    return () => {
      cancelled = true;
    };
  }, [rows, allRows, actions]);

  const fixes = useMemo(
    () => buildFixes(rows, allRows, providers, actions, t),
    [rows, allRows, providers, actions, t],
  );

  const chosen = (fix: IFix) => choices[fix.id] ?? fix.initial;
  const toApply = fixes.filter(
    (fix) => fix.choices.find((c) => c.key === chosen(fix))?.run !== undefined,
  );
  const pluginCount = new Set(fixes.map((f) => f.plugin)).size;

  const apply = async () => {
    setBusy(true);
    const undos: Undo[] = [];
    let modChanged = false;
    try {
      for (const fix of toApply) {
        const choice = fix.choices.find((c) => c.key === chosen(fix));
        if (choice?.run === undefined) continue;
        if (choice.changesMods === true) modChanged = true;
        const undo = await choice.run();
        if (undo !== undefined) undos.push(undo);
      }
    } finally {
      if (modChanged) actions.deploy();
      setBusy(false);
    }
    onDone(async () => {
      for (const undo of undos.reverse()) await undo();
      if (modChanged) actions.deploy();
    }, undos.length);
  };

  const win = document.querySelector(".mx-win");
  if (win === null || !pageActive) return null;
  return createPortal(
    // enfant direct de la grille de .mx-win : mx-layer pour ne pas y prendre une rangée
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={busy ? undefined : onClose} />
      <div aria-label={t("Resolve conflicts")} className="mx-sheet mx-flo mx-own" role="dialog">
        <SheetChrome disabled={busy} onClose={onClose} />
        <h3>{t("Resolve conflicts")}</h3>
        <div className="mx-help">
          {fixes.length === 0
            ? t("Nothing left to resolve.")
            : t(
                "{{problems}} on {{plugins}}. Nothing changes before “Apply”, and ⌘Z undoes it all.",
                {
                  problems: t("{{word}} problems", {
                    count: fixes.length,
                    word: numberWord(fixes.length, "m"),
                  }),
                  plugins: t("{{word}} plugins", {
                    count: pluginCount,
                    word: numberWord(pluginCount, "m").toLowerCase(),
                  }),
                },
              )}
        </div>
        <div className="mx-fixes">
          {fixes.map((fix) => (
            <div key={fix.id} className="mx-fix">
              <div className="mx-fh">
                <Pill icon={fix.pill.warn ? "warn" : undefined} kind={fix.pill.kind}>
                  {fix.pill.label}
                </Pill>
                <b className="mx-nm" title={fix.plugin}>
                  {fix.plugin}
                </b>
              </div>
              <p>{fix.text}</p>
              <Segmented
                items={fix.choices.map((c) => ({ key: c.key, label: c.label }))}
                value={chosen(fix)}
                onChange={(key) => setChoices((prev) => ({ ...prev, [fix.id]: key }))}
              />
            </div>
          ))}
        </div>
        {fixes.some((f) => f.fromLoot) && <LootSource />}
        <div className="mx-foot">
          <Button disabled={busy} onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button disabled={busy || toApply.length === 0} primary onClick={() => void apply()}>
            {busy ? t("Applying…") : t("Apply ({{count}})", { count: toApply.length })}
          </Button>
        </div>
      </div>
    </div>,
    win,
  );
};
