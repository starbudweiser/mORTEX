/**
 * Maquette patchs-fomod (variante A) : la feuille des patchs recommandés non installés, ouverte
 * depuis la ligne de l'Accueil.
 */
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { useMainContext } from "@/contexts";

import {
  applyPatches,
  ignorePatches,
  type IPatchState,
  patchKey,
  patchState,
  subscribePatches,
} from "../engine/fomod/patchScan";
import { count } from "../ui/format";
import { I } from "../ui/icons";
import { Button } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";

const OPEN_PATCHES_EVENT = "mortex-open-fomod-patches";
export const openPatchesSheet = () => window.dispatchEvent(new Event(OPEN_PATCHES_EVENT));

export function usePatchState(): IPatchState {
  const [s, setS] = useState<IPatchState>(patchState);
  useEffect(() => subscribePatches(setS), []);
  return s;
}

const PatchesSheet: FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const { mods, applying } = usePatchState();
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const picks = mods
    .map((m) => ({ ...m, options: m.options.filter((o) => !skipped.has(patchKey(m.modId, o))) }))
    .filter((m) => m.options.length > 0);
  const total = mods.reduce((n, m) => n + m.options.length, 0);
  const chosen = picks.reduce((n, m) => n + m.options.length, 0);
  const title =
    total === 0
      ? t("No patch to suggest")
      : t("{{count}} recommended patches are not installed", { count: total, n: count(total) });

  const toggle = (keys: string[], on: boolean) =>
    setSkipped((prev) => {
      const next = new Set(prev);
      for (const k of keys) {
        if (on) next.delete(k);
        else next.add(k);
      }
      return next;
    });

  const apply = async () => {
    setBusy(true);
    try {
      const added = await applyPatches(
        api,
        picks,
        t("No Time Machine point could be taken, so no mod was reinstalled."),
        (mod) => t("{{mod}} was reinstalled, but the patches were not added.", { mod }),
      );
      api.sendNotification?.({
        type: "success",
        message: t("{{count}} patches added", { count: added, n: count(added) }),
        displayMS: 6000,
      });
      onClose();
    } catch (err) {
      api.showErrorNotification?.(t("Could not add the patches"), err, { allowReport: false });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={busy ? undefined : onClose} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome disabled={busy} onClose={onClose} />
        <h3>{title}</h3>
        {total === 0 ? (
          <>
            <p className="mx-help">
              {t("Every patch your installers recommend is already there, or you set it aside.")}
            </p>
            <div className="mx-foot">
              <Button primary onClick={onClose}>
                {t("Close")}
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="mx-help">
              {t(
                "Their installers recommend them for content you have active. Checked ones are added, your other choices are kept.",
              )}
            </p>
            <div className="mx-patches">
              {mods.map((m) => {
                const keys = m.options.map((o) => patchKey(m.modId, o));
                const on = keys.filter((k) => !skipped.has(k)).length;
                return (
                  <section key={m.modId}>
                    <label className="mx-ghead">
                      <input
                        checked={on === keys.length}
                        disabled={busy}
                        ref={(el) => {
                          if (el !== null) el.indeterminate = on > 0 && on < keys.length;
                        }}
                        type="checkbox"
                        onChange={() => toggle(keys, on < keys.length)}
                      />
                      <b>{m.name}</b>
                      <span className="mx-tnum">{`${count(on)} / ${count(keys.length)}`}</span>
                    </label>
                    <div className="mx-inc">
                      {m.options.map((o, i) => (
                        <label key={keys[i]} title={o.plugins.join(", ")}>
                          <input
                            checked={!skipped.has(keys[i])}
                            disabled={busy}
                            type="checkbox"
                            onChange={(evt) => toggle([keys[i]], evt.currentTarget.checked)}
                          />
                          <div>{o.name}</div>
                          <span>{o.plugins.join(", ")}</span>
                        </label>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
            <div className="mx-note mx-ok">
              <I name="clock" />
              <div>
                {applying !== undefined
                  ? t("Reinstalling {{mod}}…", { mod: applying })
                  : t("A Time Machine point is taken first. Mods to reinstall: {{n}}.", {
                      n: count(picks.length),
                    })}
              </div>
            </div>
            <div className="mx-foot mx-even">
              <Button
                disabled={busy || chosen === 0}
                onClick={() => {
                  ignorePatches(picks.flatMap((m) => m.options.map((o) => patchKey(m.modId, o))));
                  onClose();
                }}
              >
                {t("Never suggest these")}
              </Button>
              <Button
                disabled={busy || chosen === 0}
                icon="plus"
                primary
                onClick={() => void apply()}
              >
                {t("Add {{count}} patches", { count: chosen, n: count(chosen) })}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const FomodPatchesLayer: FC = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_PATCHES_EVENT, show);
    return () => window.removeEventListener(OPEN_PATCHES_EVENT, show);
  }, []);
  return open ? <PatchesSheet onClose={() => setOpen(false)} /> : null;
};
