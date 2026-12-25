/**
 * La page Profils, au balisage de la maquette validée (gabarit « profPage ») : une carte par
 * profil (mods, plugins, dernière partie), activer, dupliquer, renommer, supprimer, et une
 * carte pour en créer un, vide ou copié du profil actif.
 */
import React, { type FC, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { type IProfileCard, useProfiles } from "../engine/useProfiles";
import { dayAgo } from "../ui/format";
import { I } from "../ui/icons";
import { Button, FloatingMenu, PageHeader, Pill } from "../ui/kit";
import { CompareProfilesSheet } from "./CompareProfilesSheet";

/** Les initiales du nom, comme la tuile de la maquette (« LORERIM » → « L », « Tests visuels » → « TV »). */
function mono(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .trim()
    .split(/\s+/);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}

export const ProfilesPage: FC = () => {
  const { t } = useTranslation();
  const p = useProfiles();
  const active = p.cards.find((c) => c.active);
  const activeProfile = active !== undefined ? p.profiles[active.id] : undefined;

  const [menu, setMenu] = useState<{
    card: IProfileCard;
    at: { x: number; y: number; alignRight?: boolean };
  }>();
  const closeMenu = useCallback(() => setMenu(undefined), []);
  const [comparing, setComparing] = useState<IProfileCard>();

  const newProfile = async () => {
    const actions =
      activeProfile !== undefined
        ? [t("Copy {{name}}", { name: activeProfile.name }), t("Start empty")]
        : [t("Start empty")];
    const answer = await p.askName(t("New profile"), "", actions);
    if (answer === undefined) return;
    const copyFrom = answer.action === t("Start empty") ? undefined : activeProfile;
    await p.create(copyFrom, answer.name);
  };

  const duplicate = async (card: IProfileCard) => {
    const source = p.profiles[card.id];
    if (source === undefined) return;
    const answer = await p.askName(
      t("Duplicate profile"),
      t("{{name}} (copy)", { name: card.name }),
      [t("Duplicate")],
    );
    if (answer !== undefined) await p.create(source, answer.name);
  };

  const lastLine = (card: IProfileCard) =>
    card.lastPlayed !== undefined
      ? t("Last played: {{when}}", { when: dayAgo(card.lastPlayed, t) })
      : card.lastActivated > 0
        ? t("Last activated: {{when}}", { when: dayAgo(card.lastActivated, t) })
        : t("Never activated");

  return (
    <div className="mx-page mx-own">
      <PageHeader sub={t("A profile keeps its own mod list and load order.")} title={t("Profiles")}>
        <Button icon="plus" primary onClick={() => void newProfile()}>
          {t("New profile")}
        </Button>
      </PageHeader>

      <div className="mx-pgrid mx-scroll">
        {p.cards.map((card) => (
          <div key={card.id} className="mx-pf">
            <div className="mx-top">
              <span className="mx-tile mx-lg">{mono(card.name)}</span>
              <h4 className="mx-nm" title={card.name}>
                {card.name}
              </h4>
              {card.active && (
                <Pill icon="check" kind="ok">
                  {t("Active")}
                </Pill>
              )}
            </div>
            <div className="mx-pair">
              <div>
                <small>{t("Mods")}</small>
                <b>{t("{{count}} mods", { count: card.mods })}</b>
              </div>
              <div>
                <small>{t("Plugins")}</small>
                <b>
                  {card.plugins === undefined
                    ? "—"
                    : t("{{count}} plugins", { count: card.plugins })}
                </b>
              </div>
            </div>
            <div className="mx-muted">{lastLine(card)}</div>
            <div className="mx-btns">
              {card.active ? (
                <Button disabled>{t("Active")}</Button>
              ) : (
                <Button onClick={() => p.activate(card.id)}>{t("Activate")}</Button>
              )}
              <Button onClick={() => void duplicate(card)}>{t("Duplicate")}</Button>
              <button
                aria-label={t("More")}
                className="mx-more"
                type="button"
                onClick={(evt) => {
                  const box = evt.currentTarget.getBoundingClientRect();
                  setMenu({ card, at: { x: box.right, y: box.bottom + 4, alignRight: true } });
                }}
              >
                <I name="more" />
              </button>
            </div>
          </div>
        ))}
        <button className="mx-pf mx-add" type="button" onClick={() => void newProfile()}>
          <span className="mx-tile mx-lg" style={{ background: "var(--control)" }}>
            <I name="plus" />
          </span>
          <b style={{ color: "var(--strong)" }}>{t("New profile")}</b>
          <span>
            {activeProfile !== undefined
              ? t("Start empty or copy {{name}}.", { name: activeProfile.name })
              : t("Start with an empty mod list.")}
          </span>
        </button>
      </div>

      {comparing !== undefined && (
        <CompareProfilesSheet
          base={comparing}
          others={p.cards.filter((c) => c.id !== comparing.id)}
          onClose={() => setComparing(undefined)}
        />
      )}

      {menu !== undefined && (
        <FloatingMenu
          at={menu.at}
          items={[
            { label: t("Rename…"), onSelect: () => void p.rename(menu.card.id) },
            ...(p.cards.length > 1
              ? [{ label: t("Compare…"), onSelect: () => setComparing(menu.card) }]
              : []),
            "sep",
            { label: t("Delete…"), danger: true, onSelect: () => void p.remove(menu.card.id) },
          ]}
          onClose={closeMenu}
        />
      )}
    </div>
  );
};
