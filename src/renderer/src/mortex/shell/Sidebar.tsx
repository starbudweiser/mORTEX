/** Barre latérale de la maquette (« side ») : entrées, compteurs, état de la bouteille en pied. */
import React, { type FC } from "react";
import { useTranslation } from "react-i18next";

import { useWindowContext } from "@/contexts";

import { useBottle } from "../engine/useBottle";
import { DOWNLOADS_PAGE, useCounts, useNavigation } from "../engine/useShell";
import { I, type IconName } from "../ui/icons";
import { PAGE_ICONS, PAGE_LABELS, SIDEBAR_GROUPS } from "./groups";

export const Sidebar: FC = () => {
  const { t } = useTranslation();
  const { menuIsCollapsed } = useWindowContext();
  const nav = useNavigation();
  const counts = useCounts();
  const bottle = useBottle();

  const sections = SIDEBAR_GROUPS.map((group) => {
    const entries: Array<{ id: string; label: string; icon: IconName }> = [];
    for (const id of group.ids) {
      if (id === DOWNLOADS_PAGE) {
        entries.push({ id, label: t("Downloads"), icon: "down" });
        continue;
      }
      const page = nav.pages.find((p) => p.id === id);
      if (page !== undefined) {
        entries.push({
          id,
          label: PAGE_LABELS[id] ? t(PAGE_LABELS[id]) : t(page.title, { ns: page.namespace }),
          icon: PAGE_ICONS[id] ?? "plug",
        });
      }
    }
    return { title: group.title, entries };
  });

  const countFor = (id: string): number | undefined =>
    ({
      Mods: counts.installed,
      "gamebryo-plugins": counts.plugins,
      Collections: counts.collections,
      "game-profiles": counts.profiles,
      "gamebryo-savegames": counts.saves,
    })[id] || undefined;

  const isActive = (id: string) =>
    id === DOWNLOADS_PAGE ? nav.downloadsOpen : !nav.downloadsOpen && nav.mainPage === id;

  return (
    <aside
      className={menuIsCollapsed ? "mx-side mx-ic mx-own" : "mx-side mx-own"}
      data-tour="sidebar"
    >
      <div className="mx-navlist">
        {sections
          .filter((section) => section.entries.length > 0)
          .map((section) => (
            <React.Fragment key={section.title || "home"}>
              {section.title !== "" && <div className="mx-sec">{t(section.title)}</div>}
              {section.entries.map((entry) => {
                const count = countFor(entry.id);
                const badge =
                  entry.id === DOWNLOADS_PAGE && counts.activeDownloads > 0
                    ? counts.activeDownloads
                    : undefined;
                return (
                  <button
                    key={entry.id}
                    aria-current={isActive(entry.id) ? "page" : undefined}
                    className={isActive(entry.id) ? "mx-nav mx-on" : "mx-nav"}
                    data-tour={entry.id}
                    title={menuIsCollapsed ? entry.label : undefined}
                    type="button"
                    onClick={() => nav.openPage(entry.id)}
                  >
                    <I name={entry.icon} />
                    <span className="mx-nm">{entry.label}</span>
                    {badge !== undefined ? (
                      <span className="mx-badge">{badge}</span>
                    ) : count !== undefined ? (
                      <span className="mx-ct">
                        {typeof count === "number" ? count.toLocaleString() : count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
      </div>
      {bottle !== undefined && (
        <div className="mx-sum">
          <b>
            <i style={bottle.ready ? undefined : { background: "var(--dot-warn)" }} />
            {bottle.ready ? t("Bottle ready") : t("Bottle needs attention")}
          </b>
          <span>
            {[
              bottle.value("runtime"),
              bottle.value("engine") &&
                t("{{engine}} active", {
                  engine: bottle.value("engine"),
                }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <button type="button" onClick={() => nav.openPage("DXMT workshop")}>
            {t("Open")}
          </button>
        </div>
      )}
    </aside>
  );
};
