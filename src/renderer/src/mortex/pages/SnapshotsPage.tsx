/**
 * Time Machine, au balisage de la maquette validée (gabarits « tmPage » et « tmInsp ») :
 * les points de restauration, le détail du point choisi, restaurer, comparer, supprimer.
 * La colonne « Place » de la maquette montre ici l'écart en mods avec aujourd'hui : la place
 * réelle d'un point fait de clones APFS ne se mesure pas (rien n'est copié tant qu'un fichier
 * ne change pas).
 */
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import type { ISnapshot } from "@/util/macos/timeMachine";
import { activeGameId } from "@/util/selectors";

import { SAVE_SCRIPT_GAMES } from "../engine/saves/saveIndex";
import { useTimeMachine } from "../engine/useTimeMachine";
import { Inspector } from "../shell/inspector";
import { dayTime } from "../ui/format";
import { I } from "../ui/icons";
import { Button, PageHeader, Segmented } from "../ui/kit";
import { GameVersionsView } from "./GameVersionsView";

type TmTab = "points" | "versions";

export const SnapshotsPage: FC = () => {
  const { t } = useTranslation();
  const gameId = useSelector(activeGameId);
  const withVersions = gameId !== undefined && SAVE_SCRIPT_GAMES.has(gameId);
  const [tab, setTab] = useState<TmTab>("points");
  const tabs = withVersions ? (
    <div className="mx-tmseg">
      <Segmented<TmTab>
        items={[
          { key: "points", label: t("Points") },
          { key: "versions", label: t("Game versions") },
        ]}
        value={tab}
        onChange={setTab}
      />
    </div>
  ) : null;
  return withVersions && tab === "versions" ? (
    <GameVersionsView tabs={tabs} />
  ) : (
    <PointsView tabs={tabs} />
  );
};

const PointsView: FC<{ tabs: React.ReactNode }> = ({ tabs }) => {
  const { t } = useTranslation();
  const tm = useTimeMachine();
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [comparing, setComparing] = useState(false);
  const selected = tm.snapshots.find((s) => s.id === selectedId) ?? tm.snapshots[0];

  useEffect(() => setComparing(false), [selectedId]);

  const reason = (s: ISnapshot) =>
    s.reason === "manual"
      ? t("Created by hand")
      : s.reason === "restore"
        ? t("Before a restore")
        : t("Before a deployment");
  const origin = (s: ISnapshot) =>
    s.reason === "manual"
      ? t("Created by hand")
      : t("Automatic, profile {{name}}", { name: s.profileName });

  const gap = (s: ISnapshot) => {
    const n = tm.changes(s).length;
    return n === 0 ? t("none") : t("{{count}} mods", { count: n });
  };

  const askRestore = async (s: ISnapshot) => {
    const result = await tm.api.showDialog(
      "question",
      t("Restore this point?"),
      {
        text: t(
          "Your mod list goes back to the one of {{when}}. A new point is taken just before, so you can come back.",
          { when: dayTime(s.created, t) },
        ),
      },
      [{ label: t("Cancel") }, { label: t("Restore"), default: true }],
    );
    if (result.action === t("Restore")) void tm.restore(s);
  };

  const askDelete = async (s: ISnapshot) => {
    const result = await tm.api.showDialog(
      "question",
      t("Delete this point?"),
      {
        text: t("The restore point of {{when}} is deleted for good.", {
          when: dayTime(s.created, t),
        }),
      },
      [{ label: t("Cancel"), default: true }, { label: t("Delete") }],
    );
    if (result.action === t("Delete")) void tm.remove(s);
  };

  const otherProfile = selected !== undefined && selected.profileId !== tm.profile?.id;
  const changes = selected !== undefined ? tm.changes(selected) : [];

  return (
    <div className="mx-page mx-own">
      <PageHeader
        sub={t("{{count}} points kept · APFS clones, no copy of your files", {
          count: tm.snapshots.length,
        })}
        title={t("Time Machine")}
      >
        <Button
          disabled={tm.busy !== undefined || !tm.available}
          icon="clock"
          primary
          onClick={() => void tm.take()}
        >
          {tm.busy === "take" ? t("Creating…") : t("Create a point")}
        </Button>
      </PageHeader>
      {tabs}

      {!tm.available ? (
        <div className="mx-drop">
          <I name="warn" />
          <span>
            {t("Snapshots need the game, its mods folder and the bottle on the same APFS disk.")}
          </span>
        </div>
      ) : (
        <>
          <div className="mx-tbl">
            <div className="mx-th mx-ctm">
              <span>{t("Restore point")}</span>
              <span>{t("Date")}</span>
              <span>{t("Mods")}</span>
              <span>{t("Gap")}</span>
              <span />
            </div>
            <div className="mx-rows mx-scroll">
              {tm.snapshots.length === 0 && (
                <div className="mx-tr mx-tall">
                  <span className="mx-muted">
                    {t("No snapshot yet: the first one is taken at the next deployment.")}
                  </span>
                </div>
              )}
              {tm.snapshots.map((s) => (
                <div
                  key={s.id}
                  className={`mx-tr mx-tall mx-ctm${s.id === selected?.id ? " mx-on" : ""}`}
                  onClick={() => setSelectedId(s.id)}
                >
                  <div className="mx-t2">
                    <span className="mx-nm">{reason(s)}</span>
                    <small className="mx-nm">{origin(s)}</small>
                  </div>
                  <span className="mx-muted mx-nm">{dayTime(s.created, t)}</span>
                  <span className="mx-muted mx-tnum">{s.enabledCount}</span>
                  <span className="mx-muted mx-nm mx-tnum">{gap(s)}</span>
                  <button
                    aria-label={t("Delete this point…")}
                    className="mx-ibtn mx-rowib"
                    title={t("Delete this point…")}
                    type="button"
                    onClick={(evt) => {
                      evt.stopPropagation();
                      void askDelete(s);
                    }}
                  >
                    <I name="more" />
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="mx-drop">
            <I name="info" />
            <span>
              {t(
                "A point is taken before every deployment. All points of the last 24 h are kept, then one per day up to {{days}} days.",
                {
                  days: tm.keepDays,
                },
              )}
            </span>
          </div>
        </>
      )}

      {selected !== undefined && (
        <Inspector>
          <div className="mx-ih">
            <span className="mx-tile mx-lg">
              <I name="clock" />
            </span>
            <div style={{ minWidth: 0 }}>
              <h3>{reason(selected)}</h3>
              <p>{dayTime(selected.created, t)}</p>
            </div>
          </div>
          <div className="mx-note mx-ok">
            <I name="undo" />
            <div>
              {t(
                "Restoring replaces your mod list with the one of this point. A new point is taken just before, so you can come back.",
              )}
            </div>
          </div>
          {otherProfile && (
            <div className="mx-note mx-warn">
              <I name="warn" />
              <div>
                {t("This point belongs to the profile {{name}}: switch to it first.", {
                  name: selected.profileName,
                })}
              </div>
            </div>
          )}
          <div className="mx-ist">{t("Details")}</div>
          <div className="mx-kv">
            <div>
              <span>{t("Mods at this point")}</span>
              <b className="mx-tnum">{selected.enabledCount}</b>
            </div>
            <div>
              <span>{t("Gap with today")}</span>
              <b className="mx-tnum">{gap(selected)}</b>
            </div>
            <div>
              <span>{t("Profile")}</span>
              <b>{selected.profileName}</b>
            </div>
          </div>
          {comparing && (
            <div className="mx-kv">
              {changes.length === 0 ? (
                <div>
                  <span>{t("Same mods as now")}</span>
                </div>
              ) : (
                changes.slice(0, 12).map((c) => (
                  <div key={c.id}>
                    <span className="mx-nm" style={{ color: "var(--tx)", flex: 1 }}>
                      {c.label}
                    </span>
                    <b>
                      {c.kind === "added"
                        ? t("would be removed")
                        : c.kind === "removed"
                          ? t("would come back")
                          : c.kind === "enabled"
                            ? t("would be disabled")
                            : t("would be enabled")}
                    </b>
                  </div>
                ))
              )}
            </div>
          )}
          <div className="mx-acts">
            <Button
              disabled={tm.busy !== undefined || otherProfile}
              primary
              onClick={() => void askRestore(selected)}
            >
              {tm.busy === selected.id ? t("Restoring…") : t("Restore this point…")}
            </Button>
            <Button onClick={() => setComparing((v) => !v)}>
              {comparing ? t("Hide the comparison") : t("Compare")}
            </Button>
            <Button
              danger
              disabled={tm.busy !== undefined}
              onClick={() => void askDelete(selected)}
            >
              {t("Delete this point…")}
            </Button>
          </div>
        </Inspector>
      )}
    </div>
  );
};
