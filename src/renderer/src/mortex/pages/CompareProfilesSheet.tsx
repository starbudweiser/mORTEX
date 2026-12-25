/**
 * Profils › Comparer : les mods actifs dans un profil et pas dans l'autre, à copier en
 * Markdown. Lecture seule.
 */
import React, { type FC, useState } from "react";
import { useTranslation } from "react-i18next";

import { useMainContext } from "@/contexts";
import type { IState } from "@/types/IState";

import { diffMarkdown, diffProfiles } from "../engine/profileDiff";
import { modLabel } from "../engine/useHomeData";
import type { IProfileCard } from "../engine/useProfiles";
import { count } from "../ui/format";
import { Button, Segmented } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";

export const CompareProfilesSheet: FC<{
  base: IProfileCard;
  others: IProfileCard[];
  onClose: () => void;
}> = ({ base, others, onClose }) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const [otherId, setOtherId] = useState(others[0].id);
  const other = others.find((c) => c.id === otherId) ?? others[0];

  const state: IState = api.getState();
  const a = state.persistent.profiles[base.id];
  const b = state.persistent.profiles[other.id];
  const mods = state.persistent.mods[a?.gameId ?? ""] ?? {};
  const diff = diffProfiles(a?.modState, b?.modState, new Set(Object.keys(mods)));
  const names = (ids: string[]) =>
    ids.map((id) => modLabel(mods[id])).sort((x, y) => x.localeCompare(y));
  const onlyA = names(diff.onlyA);
  const onlyB = names(diff.onlyB);
  const title = t("Compare profiles");

  const column = (name: string, list: string[]) => (
    <div>
      <div className="mx-ist">{t("Only in {{name}} ({{n}})", { name, n: count(list.length) })}</div>
      <div className="mx-plist">
        {list.length === 0 ? <div>{t("Nothing")}</div> : list.map((n) => <div key={n}>{n}</div>)}
      </div>
    </div>
  );

  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={onClose} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome onClose={onClose} />
        <h3>{title}</h3>
        <p className="mx-help">
          {t("{{name}} against", { name: base.name })} {other.name} ·{" "}
          {t("{{n}} mods in both", { n: count(diff.both) })}
        </p>
        {others.length > 1 && (
          <Segmented<string>
            items={others.map((c) => ({ key: c.id, label: c.name }))}
            value={other.id}
            onChange={setOtherId}
          />
        )}
        {column(base.name, onlyA)}
        {column(other.name, onlyB)}
        <div className="mx-foot mx-even">
          <Button onClick={onClose}>{t("Close")}</Button>
          <Button
            primary
            onClick={() => {
              void window.api.clipboard.writeText(
                diffMarkdown(base.name, other.name, onlyA, onlyB),
              );
              api.sendNotification?.({
                type: "success",
                message: t("Comparison copied"),
                displayMS: 4000,
              });
            }}
          >
            {t("Copy as Markdown")}
          </Button>
        </div>
      </div>
    </div>
  );
};
