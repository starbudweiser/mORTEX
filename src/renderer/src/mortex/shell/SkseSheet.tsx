/**
 * « Plugins SKSE » (écran « skse » de la maquette) : chaque DLL de Data/SKSE/Plugins lue comme
 * SKSE le fait au lancement, avec la raison de chaque refus et le mod qui la fournit.
 */
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { setOpenMainPage } from "@/actions/session";
import { setModEnabled } from "@/extensions/profile_management/actions/profiles";
import type { IState } from "@/types/IState";
import { activeProfile } from "@/util/selectors";

import { requestModSelection } from "../engine/modSelection";
import type { ISksePlugin } from "../engine/skse";
import {
  type ISksePluginRow,
  type ISkseView,
  SKSE_CHANGED_EVENT,
  useSkse,
} from "../engine/useSkse";
import { I } from "../ui/icons";
import { Button, Pill, Segmented } from "../ui/kit";

export const OPEN_SKSE_EVENT = "mortex-open-skse";
export const openSkseSheet = () => window.dispatchEvent(new Event(OPEN_SKSE_EVENT));

type TFn = (key: string, options?: Record<string, unknown>) => string;

/** La raison d'un refus, en une phrase. */
export function skseReason(t: TFn, p: ISksePlugin, view: Pick<ISkseView, "game" | "skse">): string {
  const game = view.game ?? "?";
  const skse = view.skse ?? "?";
  switch (p.reason) {
    case "legacy32":
      return t("Written for the old 32-bit Skyrim (Legendary Edition): it cannot load.");
    case "noVersionData":
      return t(
        "Made for Skyrim 1.5.97 (Special Edition before 2021) or Skyrim VR: SKSE {{skse}} will skip it.",
        { skse },
      );
    case "aeOnly":
      return t(
        "Made for Skyrim 1.6 (Anniversary Edition): SKSE {{skse}} for 1.5.97 will skip it.",
        { skse },
      );
    case "badData":
      return t("Its version data is invalid: SKSE will skip it.");
    case "unknownMethod":
      return t("It uses a compatibility method this SKSE does not know: update SKSE.");
    case "addressLibraryMissing":
      return t("It needs the Address Library for Skyrim {{game}}, which is missing.", { game });
    case "addressLibraryV5":
      return t("It must be rebuilt for the new Address Library.");
    case "pre629":
      return t("Made for Skyrim versions before 1.6.629 only.");
    case "versionList":
      return t(
        "Written for Skyrim {{versions}} only. A version for {{game}} may exist on its page.",
        {
          versions: (p.supports ?? []).join(", ") || "?",
          game,
        },
      );
    case "newerSkse":
      return t("It needs SKSE {{needs}} or newer (installed: {{skse}}).", { needs: p.needs, skse });
    case "unreadable":
      return t("The file cannot be read.");
    default:
      return "";
  }
}

const tile = (file: string) =>
  file
    .replace(/\.dll$/i, "")
    .slice(0, 2)
    .toUpperCase();

export const SkseSheet: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const profile = useSelector((state: IState) => activeProfile(state));
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"fix" | "all">("fix");
  const { view, refresh } = useSkse();

  useEffect(() => {
    const show = () => {
      setOpen(true);
      setFilter("fix");
      refresh();
    };
    window.addEventListener(OPEN_SKSE_EVENT, show);
    return () => window.removeEventListener(OPEN_SKSE_EVENT, show);
  }, [refresh]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (evt: KeyboardEvent) => {
      if (evt.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const showMod = (row: ISksePluginRow) => {
    if (row.provider === undefined) return;
    requestModSelection(row.provider.modId);
    dispatch(setOpenMainPage("Mods", false));
    setOpen(false);
  };
  const disableMod = (row: ISksePluginRow) => {
    if (row.provider === undefined || profile === undefined) return;
    dispatch(setModEnabled(profile.id, row.provider.modId, false));
    window.dispatchEvent(new Event(SKSE_CHANGED_EVENT));
  };

  const rows = (view?.plugins ?? []).filter((p) => p.helper !== true);
  const shown = filter === "fix" ? (view?.failing ?? []) : rows;

  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={() => setOpen(false)} />
      <div className="mx-sheet mx-flo" role="dialog" aria-label={t("SKSE plugins")}>
        <h3>{t("SKSE plugins")}</h3>
        <div className="mx-help">
          {view === undefined
            ? t("Reading the SKSE plugins…")
            : `${t("Skyrim {{game}}", { game: view.game ?? "?" })} · ${
                view.skse !== undefined
                  ? t("SKSE {{version}}", { version: view.skse })
                  : t("SKSE not found")
              } · ${view.addressLibrary ? t("Address Library present") : t("Address Library missing")}. ${
                view.failing.length === 0
                  ? t("mORTEX reads each DLL as SKSE does at launch: all {{total}} will load.", {
                      total: view.total,
                    })
                  : t(
                      "mORTEX reads each DLL as SKSE does at launch: {{count}} of {{total}} will not load.",
                      {
                        count: view.failing.length,
                        total: view.total,
                      },
                    )
              }`}
        </div>
        {view !== undefined && (
          <Segmented<"fix" | "all">
            items={[
              { key: "fix", label: t("To fix"), count: view.failing.length },
              { key: "all", label: t("All"), count: view.total },
            ]}
            value={filter}
            onChange={setFilter}
          />
        )}
        <div className="mx-fixes mx-agentlist">
          {shown.map((row) => (
            <div key={row.file} className="mx-fix">
              <div className="mx-fh">
                <span className="mx-tile">{tile(row.file)}</span>
                <b className="mx-nm">
                  {row.file}
                  {(row.name !== undefined || row.author !== undefined) && (
                    <small className="mx-fsub">
                      {[
                        [row.name, row.version].filter(Boolean).join(" "),
                        row.author !== undefined
                          ? t("by {{author}}", { author: row.author })
                          : undefined,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  )}
                </b>
                {row.loads ? (
                  <Pill icon="check" kind="ok">
                    {t("Will load")}
                  </Pill>
                ) : (
                  <Pill icon="warn" kind="conf">
                    {t("Will not load")}
                  </Pill>
                )}
              </div>
              {!row.loads && (
                <>
                  <p>
                    {skseReason(t, row, view!)}
                    {row.provider !== undefined &&
                      ` ${t("Provided by the mod “{{mod}}”.", { mod: row.provider.label })}`}
                  </p>
                  {row.provider !== undefined && (
                    <div className="mx-acts">
                      <Button onClick={() => showMod(row)}>{t("Show the mod")}</Button>
                      {row.provider.enabled && (
                        <Button onClick={() => disableMod(row)}>{t("Disable the mod")}</Button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
          {view !== undefined && shown.length === 0 && (
            <div className="mx-fix">
              <div className="mx-fh">
                <span className="mx-tile">
                  <I name="check" />
                </span>
                <b className="mx-nm">{t("Every SKSE plugin will load.")}</b>
              </div>
            </div>
          )}
        </div>
        <div className="mx-foot">
          <Button onClick={() => setOpen(false)}>{t("Close")}</Button>
        </div>
      </div>
    </div>
  );
};
