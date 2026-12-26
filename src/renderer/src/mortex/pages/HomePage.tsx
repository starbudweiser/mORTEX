/**
 * L'Accueil, au balisage de la maquette validée (gabarit « homePage ») : À faire, Avant de jouer,
 * Activité récente, Bouteille CrossOver, Time Machine, Téléchargements. Les données viennent du
 * moteur par useHomeData ; aucune vue de mORTEX n'est affichée ici.
 */
import React, { type FC, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { setOpenMainPage } from "@/actions";
import { formatSize, useDuplicates } from "@/extensions/bottle_health/useDuplicates";
import { markHistoryReverted } from "@/extensions/history_management/actions";
import { selectModsTableView } from "@/extensions/mod_management/actions/modsTableViews";
import type { IExtensionApi } from "@/types/IExtensionContext";

import { modLabel, useHomeData } from "../engine/useHomeData";
import { usePapyrus } from "../engine/usePapyrus";
import { useSkse } from "../engine/useSkse";
import { openPatchesSheet, usePatchState } from "../shell/FomodPatchesLayer";
import { openPapyrusSheet } from "../shell/PapyrusSheet";
import { openFreezeSheet, openReportSheet } from "../shell/PluginsReportLayer";
import { openSkseSheet } from "../shell/SkseSheet";
import { ago, count, dayTime, numberWord, size, speed } from "../ui/format";
import { I } from "../ui/icons";
import { requestDamagedFilter, useCheckState } from "./FilesDamaged";

/** « A et B », « A et 2 autres » */
function names(list: string[], t: (k: string, o?: object) => string): string {
  if (list.length === 1) return list[0];
  if (list.length === 2) return t("{{a}} and {{b}}", { a: list[0], b: list[1] });
  return t("{{a}} and {{count}} others", { a: list[0], count: list.length - 1 });
}

const Li: FC<{ title: ReactNode; small?: ReactNode; children?: ReactNode; extra?: ReactNode }> = ({
  title,
  small,
  children,
  extra,
}) => (
  <div className="mx-li">
    <div className="mx-t">
      {title}
      {small !== undefined && <small>{small}</small>}
      {extra}
    </div>
    {children}
  </div>
);

/** Ligne « Fichiers en double » de la carte bouteille : analyse à la demande, puis clones APFS. */
function DuplicatesRow({ api }: { api: IExtensionApi }) {
  const { t } = useTranslation();
  const { staging, found, busy, recoverable, analyze, reclaim } = useDuplicates(api);
  if (staging === undefined) {
    return null;
  }
  const value =
    found === undefined
      ? t("Not analyzed")
      : recoverable
        ? t("{{size}} to reclaim ({{count, number}} files)", {
            size: formatSize(found.savings, t),
            count: found.files,
          })
        : t("None");
  return (
    <div className="mx-dup" data-testid="home-duplicates">
      <div>
        <small>{t("Duplicate files")}</small>
        <b>{value}</b>
      </div>
      <button
        className={recoverable ? "mx-btn mx-pri" : "mx-btn"}
        disabled={busy}
        type="button"
        onClick={recoverable ? reclaim : analyze}
      >
        {recoverable ? t("Reclaim") : t("Analyze")}
      </button>
    </div>
  );
}

export const HomePage: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const fileCheck = useCheckState();
  const patches = usePatchState().mods.reduce((n, m) => n + m.options.length, 0);
  const home = useHomeData();
  const skse = useSkse().view;
  const papyrus = usePapyrus().view;
  const { api } = home;
  const open = (page: string) => dispatch(setOpenMainPage(page, false));

  // À faire
  const missing = home.collections.reduce((sum, c) => sum + c.missing, 0);
  const todo: ReactNode[] = [];
  if (home.updates.length > 0) {
    todo.push(
      <Li
        key="updates"
        small={t("including {{names}}", {
          names: names(home.updates.map(modLabel).slice(0, 2), t),
        })}
        title={t("{{count}} mod updates", { count: home.updates.length })}
      >
        <button
          className="mx-btn"
          type="button"
          onClick={() => {
            dispatch(selectModsTableView("updates"));
            open("Mods");
          }}
        >
          {t("View")}
        </button>
      </Li>,
    );
  }
  if (home.conflicts.length > 0) {
    todo.push(
      <Li
        key="conflicts"
        small={names(home.conflicts.map(modLabel), t)}
        title={t("{{count}} conflicts to resolve", { count: home.conflicts.length })}
      >
        <button
          className="mx-btn"
          type="button"
          onClick={() => api.events.emit("mortex-show-conflicts")}
        >
          {t("Resolve")}
        </button>
      </Li>,
    );
  }
  if (home.collections.length > 0) {
    todo.push(
      <Li
        key="collections"
        small={t("{{count}} mods left to install", { count: missing })}
        title={t("{{count}} collection to finish", { count: home.collections.length })}
      >
        <button
          className="mx-btn"
          type="button"
          onClick={() => api.events.emit("resume-collection", home.gameId, home.collections[0].id)}
        >
          {t("Continue")}
        </button>
      </Li>,
    );
  }

  // Avant de jouer : seulement les vérifications que le moteur sait faire
  const deployOk = !home.deploy.needToDeploy && !home.deploy.isPurged;
  const engine = home.bottle?.value("engine");
  const checks: Array<{
    key: string;
    ok: boolean;
    label: string;
    action?: () => void;
    /** pas encore vérifié : icône d'information, ne compte pas comme un échec */
    pending?: boolean;
    actionLabel?: string;
  }> = [
    {
      key: "deploy",
      ok: deployOk,
      label: deployOk
        ? t("Deployment up to date")
        : home.deploy.isPurged
          ? t("Mods purged: deploy them before playing")
          : t("Changes waiting to be deployed"),
    },
    {
      key: "loot",
      ok: home.autoSort && !home.sortPending,
      label: home.sortPending
        ? t("Load order to sort with LOOT")
        : home.autoSort
          ? t("Load order sorted by LOOT")
          : t("Automatic LOOT sorting is off"),
    },
  ];
  const crashing = fileCheck.issues.filter((r) => r.issue.level === "crash").length;
  if (fileCheck.finished !== undefined) {
    checks.push({
      key: "files",
      ok: crashing === 0,
      label:
        crashing === 0
          ? t("No damaged file that crashes the game")
          : t("{{count}} damaged files crash the game", { count: crashing }),
      action:
        crashing === 0
          ? undefined
          : () => {
              requestDamagedFilter();
              dispatch(setOpenMainPage("mortex_files", false));
            },
    });
  }
  if (patches > 0) {
    checks.push({
      key: "patches",
      ok: false,
      pending: true,
      label: t("{{count}} recommended patches are not installed", {
        count: patches,
        n: count(patches),
      }),
      action: openPatchesSheet,
    });
  }
  if (home.scriptExtender !== undefined) {
    const se = home.scriptExtender;
    checks.push({
      key: "skse",
      ok: se.skse && se.addressLibrary,
      label:
        se.skse && se.addressLibrary
          ? t("SKSE64 and Address Library present")
          : !se.skse
            ? t("SKSE64 not found in the game folder")
            : t("Address Library not found"),
    });
  }
  if (skse !== undefined && skse.total > 0) {
    const bad = skse.failing.length;
    checks.push({
      key: "skse-plugins",
      ok: bad === 0,
      label:
        bad === 0
          ? t("{{count}} SKSE plugins compatible with Skyrim {{game}}", {
              count: skse.total,
              game: skse.game ?? "",
            })
          : t("{{count}} SKSE plugins will not load", { count: bad }),
      action: bad === 0 ? undefined : openSkseSheet,
    });
  }
  if (papyrus !== undefined) {
    const watch = papyrus.scripts.length + papyrus.conflicts.length;
    checks.push(
      !papyrus.installed
        ? {
            key: "papyrus",
            ok: false,
            pending: true,
            label: t("Papyrus scripts not checked"),
            action: openPapyrusSheet,
            actionLabel: t("Check"),
          }
        : {
            key: "papyrus",
            ok: watch === 0 && papyrus.error === undefined,
            label:
              papyrus.error !== undefined
                ? t("pex could not read the scripts")
                : watch === 0
                  ? t("No Papyrus script to watch")
                  : t("{{count}} scripts to watch", { count: watch }),
            action: watch === 0 && papyrus.error === undefined ? undefined : openPapyrusSheet,
          },
    );
  }
  if (home.bottle !== undefined) {
    checks.push({
      key: "bottle",
      ok: home.bottle.ready,
      label: home.bottle.ready
        ? t("CrossOver bottle ready, {{engine}} active", { engine: engine ?? "" })
        : t("The CrossOver bottle needs attention"),
    });
  }
  const failed = checks.filter((c) => !c.ok && c.pending !== true).length;
  const pendingCheck = checks.some((c) => c.pending === true);

  const snapshot = home.snapshots?.[0];
  const snapshotTitle = (reason: string | undefined) =>
    reason === "manual"
      ? t("Created by hand")
      : reason === "restore"
        ? t("Before a restore")
        : t("Before a deployment");

  const active = home.downloads.filter((d) => d.state === "started");

  return (
    <div className="mx-page mx-own">
      <div className="mx-ph">
        <div className="mx-tt">
          <h2>{t("Home")}</h2>
          <p>
            {home.gameTitle}
            {home.profileName !== undefined && (
              <>
                {" · "}
                {t("profile")} <b>{home.profileName}</b>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="mx-home">
        <div className="mx-col" data-tour="home">
          <div className="mx-card">
            <h3>
              <span className="mx-hic mx-hic-orange">
                <I name="bell" />
              </span>
              {t("To do")}
            </h3>
            <div className="mx-sub">
              {todo.length === 0
                ? t("Nothing needs your attention.")
                : t("{{count}} things need your attention.", { count: todo.length })}
            </div>
            {todo}
          </div>

          <div className="mx-card" data-tour="home-checks">
            <h3>
              <span className="mx-hic mx-hic-green">
                <I name="check" />
              </span>
              {t("Before you play")}
            </h3>
            <div className="mx-sub">
              {failed === 0 && pendingCheck
                ? t("{{word}} checks passed, the scripts are not checked yet.", {
                    word: numberWord(checks.length - 1),
                    count: checks.length - 1,
                  })
                : failed === 0
                  ? t("{{word}} checks, all passed.", {
                      word: numberWord(checks.length),
                      count: checks.length,
                    })
                  : t("{{count}} checks to look at.", { count: failed })}
            </div>
            {checks.map((c) => (
              <div key={c.key} className={c.ok ? "mx-chk" : "mx-chk mx-bad"}>
                <I name={c.ok ? "check" : c.pending === true ? "info" : "warn"} />
                {c.action === undefined ? (
                  c.label
                ) : (
                  <>
                    <span>{c.label}</span>
                    <button className="mx-btn" type="button" onClick={c.action}>
                      {c.actionLabel ?? t("See")}
                    </button>
                  </>
                )}
              </div>
            ))}
            <div className="mx-chk mx-wrap">
              <I name="info" />
              <span>{t("A problem in game?")}</span>
              <div>
                <button className="mx-btn" type="button" onClick={openFreezeSheet}>
                  {t("It froze?")}
                </button>
                <button className="mx-btn" type="button" onClick={openReportSheet}>
                  {t("Prepare a report…")}
                </button>
              </div>
            </div>
            {!deployOk && (
              <button
                className="mx-btn mx-pri"
                style={{ width: "100%" }}
                type="button"
                onClick={() => home.deploy.deploy()}
              >
                {t("Deploy")}
              </button>
            )}
          </div>

          <div className="mx-card">
            <h3>
              <span className="mx-hic mx-hic-blue">
                <I name="clock" />
              </span>
              {t("Recent activity")}
            </h3>
            {home.activity.length === 0 && <Li small={t("Nothing yet.")} title="" />}
            {home.activity.map((item) => (
              <Li
                key={item.event.id ?? `${item.event.type}-${item.event.timestamp}`}
                small={item.event.timestamp ? ago(item.event.timestamp, t) : undefined}
                title={item.label}
              >
                {item.revert !== undefined && (
                  <button
                    className="mx-btn"
                    title={item.revert.label}
                    type="button"
                    onClick={() => {
                      dispatch(markHistoryReverted(item.stackId, item.event));
                      void item.revert?.run();
                    }}
                  >
                    {t("Undo")}
                  </button>
                )}
              </Li>
            ))}
          </div>
        </div>

        <div className="mx-col">
          {home.bottle !== undefined && (
            <div className="mx-card">
              <h3>
                <span className="mx-hic mx-hic-violet">
                  <I name="flask" />
                </span>
                {t("CrossOver bottle")}
              </h3>
              <div className="mx-sub">
                {home.bottle.ready ? t("Ready, nothing to adjust.") : t("Needs attention.")}
              </div>
              <div className="mx-pair">
                <div>
                  <small>{t("Version")}</small>
                  <b>{home.bottle.value("runtime") ?? "—"}</b>
                </div>
                <div>
                  <small>{t("Rendering")}</small>
                  <b>{engine ? t("{{engine}} active", { engine }) : "—"}</b>
                </div>
              </div>
              <div className="mx-pair">
                <div>
                  <small>{t("Space saved")}</small>
                  <b className="mx-big">{home.clones ? size(home.clones.bytes) : "—"}</b>
                </div>
                <div>
                  <small>{t("APFS clones")}</small>
                  <b className="mx-big mx-tnum">{home.clones ? count(home.clones.count) : "—"}</b>
                </div>
              </div>
              <DuplicatesRow api={api} />
              <button
                className="mx-btn"
                style={{ width: "100%" }}
                type="button"
                onClick={() => open("DXMT workshop")}
              >
                {t("Open the DXMT workshop")}
              </button>
            </div>
          )}

          <div className="mx-card">
            <h3>
              <span className="mx-hic mx-hic-cyan">
                <I name="undo" />
              </span>
              {t("Time Machine")}
            </h3>
            <div className="mx-sub">
              {snapshot
                ? t("Last restore point {{when}}.", { when: ago(snapshot.created, t) })
                : t("No restore point yet.")}
            </div>
            {snapshot !== undefined && (
              <Li small={dayTime(snapshot.created, t)} title={snapshotTitle(snapshot.reason)}>
                <button className="mx-btn" type="button" onClick={() => open("Time Machine")}>
                  {t("Restore…")}
                </button>
              </Li>
            )}
          </div>

          <div className="mx-card">
            <h3>
              <span className="mx-hic mx-hic-indigo">
                <I name="down" />
              </span>
              {t("Downloads")}
            </h3>
            <div className="mx-sub">
              {home.downloads.length === 0
                ? t("Nothing downloading.")
                : t("{{count}} in progress · {{speed}}", {
                    count: home.downloads.length,
                    speed: speed(home.speed),
                  })}
            </div>
            {home.downloads.slice(0, 3).map((dl) => {
              const remaining =
                dl.state === "started" &&
                home.speed > 0 &&
                active.length === 1 &&
                dl.size > dl.received
                  ? Math.max(1, Math.round((dl.size - dl.received) / home.speed / 60))
                  : undefined;
              return (
                <Li
                  key={dl.id}
                  extra={
                    dl.state === "started" ? (
                      <div className="mx-prog" style={{ marginTop: 6 }}>
                        <i style={{ width: `${dl.percent}%` }} />
                      </div>
                    ) : undefined
                  }
                  small={
                    dl.state === "started"
                      ? remaining !== undefined
                        ? t("{{percent}} % · {{count}} min left", {
                            percent: dl.percent,
                            count: remaining,
                          })
                        : `${dl.percent} %`
                      : t("waiting")
                  }
                  title={dl.name}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
