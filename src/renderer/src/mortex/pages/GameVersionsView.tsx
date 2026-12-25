/**
 * Time Machine › Versions du jeu (écrans « A » et « H » de la maquette version-jeu) : les copies
 * de Skyrim gardées, ce qui se charge avec chacune, la remise et le réglage de Steam.
 */
import React, { type FC, type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import type { IKeptVersion } from "../engine/gameVersions/gameVersions";
import { type IVersionRow, useGameVersions } from "../engine/gameVersions/useGameVersions";
import { askRestore, keepCurrent, removeKept } from "../engine/gameVersions/versionGuard";
import { Inspector } from "../shell/inspector";
import { count, dayTime, size } from "../ui/format";
import { I } from "../ui/icons";
import { Button, PageHeader, Pill } from "../ui/kit";

const shortSha = (sha: string) => `${sha.slice(0, 4)}…${sha.slice(-4)}`;

export const GameVersionsView: FC<{ tabs: ReactNode }> = ({ tabs }) => {
  const { t } = useTranslation();
  const { api, view, busy, setBusy, setSteam } = useGameVersions(true);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const now = view.now;
  const known = view.rows.some((r) => r.current);
  const selected = view.rows.find((r) => r.kept.id === selectedId) ?? view.rows[0];

  const why = (k: IKeptVersion) =>
    k.reason === "manual"
      ? t("kept by hand")
      : k.reason === "restore"
        ? t("kept before a restore")
        : t("after {{count}} games without a crash", { count: k.plays, n: count(k.plays) });

  // DLL qui se chargent aujourd'hui et ne se chargeraient plus avec la copie choisie
  const lost =
    selected === undefined
      ? 0
      : Math.max(0, (view.nowStats?.loads ?? selected.stats.total) - selected.stats.loads);

  const skseLabel = (r: IVersionRow) =>
    r.kept.skse === undefined
      ? "—"
      : r.current || r.kept.skseKept !== true
        ? r.kept.skse
        : t("{{version}}, kept", { version: r.kept.skse });

  const keep = async () => {
    setBusy("keep");
    try {
      await keepCurrent(api);
    } finally {
      setBusy(undefined);
    }
  };

  const askDelete = async (k: IKeptVersion) => {
    const result = await api.showDialog(
      "question",
      t("Delete this copy?"),
      {
        text: t(
          "The copy of Skyrim {{version}} kept on {{when}} is deleted for good. The game in place does not change.",
          { version: k.version, when: dayTime(k.created, t) },
        ),
      },
      [{ label: t("Cancel"), default: true }, { label: t("Delete") }],
    );
    if (result.action === t("Delete")) void removeKept(api, k.id);
  };

  const steamHint =
    now?.autoUpdate === "launch"
      ? t("Steam only updates Skyrim if you start it from Steam. PLAY in mORTEX goes through SKSE.")
      : t(
          "Steam can replace the game as soon as it is open. mORTEX changes this setting while Steam is closed.",
        );

  const sub = t("{{count}} game versions kept", {
    count: view.rows.length,
    n: count(view.rows.length),
  });

  return (
    <div
      className="mx-page mx-own"
      style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
    >
      <PageHeader sub={sub} title={t("Time Machine")}>
        <Button
          disabled={busy !== undefined || !view.supported || known || now?.exeSha === undefined}
          icon="plus"
          title={known ? t("This version is already kept.") : undefined}
          onClick={() => void keep()}
        >
          {busy === "keep" ? t("Keeping…") : t("Keep the version in place")}
        </Button>
      </PageHeader>
      {tabs}

      {!view.supported ? (
        <div className="mx-drop">
          <I name="info" />
          <span>{t("Game versions are kept for Skyrim Special Edition only, for now.")}</span>
        </div>
      ) : (
        <>
          <div className="mx-tbl" style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
            <div className="mx-th mx-vgc">
              <span>{t("Version")}</span>
              <span>{t("State")}</span>
              <span>SKSE</span>
              <span>{t("Kept on")}</span>
              <span>{t("Space used")}</span>
              <span />
            </div>
            {!known && now?.version !== undefined && (
              <div className="mx-tr mx-tall mx-vgc">
                <div className="mx-t2">
                  <span className="mx-nm">Skyrim {now.version}</span>
                  <small className="mx-nm">{t("in place, not kept yet")}</small>
                </div>
                <span>
                  {view.rows.length > 0 ? (
                    <Pill icon="warn" kind="conf">
                      {t("Changed by Steam")}
                    </Pill>
                  ) : (
                    <Pill icon="check" kind="ok">
                      {t("In place")}
                    </Pill>
                  )}
                </span>
                <span className="mx-muted mx-nm">
                  {now.skse !== undefined ? `SKSE ${now.skse}` : "—"}
                </span>
                <span className="mx-muted mx-nm">—</span>
                <span className="mx-muted mx-nm mx-tnum">—</span>
                <span />
              </div>
            )}
            {view.rows.length === 0 && !view.loading && (
              <div className="mx-tr mx-tall">
                <span className="mx-muted">
                  {t(
                    "No version kept yet: the first one is kept after a game of more than 5 minutes without a crash.",
                  )}
                </span>
              </div>
            )}
            {view.rows.map((r, i) => (
              <div
                key={r.kept.id}
                className={`mx-tr mx-tall mx-vgc${i % 2 ? " mx-odd" : ""}${r.kept.id === selected?.kept.id ? " mx-on" : ""}`}
                onClick={() => setSelectedId(r.kept.id)}
              >
                <div className="mx-t2">
                  <span className="mx-nm">Skyrim {r.kept.version}</span>
                  <small className="mx-nm">{why(r.kept)}</small>
                </div>
                <span>
                  {r.current ? (
                    <Pill icon="check" kind="ok">
                      {t("In place")}
                    </Pill>
                  ) : (
                    <Pill icon="lock" kind="off">
                      {t("Kept")}
                    </Pill>
                  )}
                </span>
                <span className="mx-muted mx-nm">
                  {r.kept.skse !== undefined ? `SKSE ${r.kept.skse}` : "—"}
                </span>
                <span className="mx-muted mx-nm">{dayTime(r.kept.created, t)}</span>
                <span className="mx-muted mx-nm mx-tnum">{size(r.bytes)}</span>
                <button
                  aria-label={t("Delete this copy…")}
                  className="mx-ibtn mx-rowib"
                  disabled={r.current}
                  title={t("Delete this copy…")}
                  type="button"
                  onClick={(evt) => {
                    evt.stopPropagation();
                    void askDelete(r.kept);
                  }}
                >
                  <I name="more" />
                </button>
              </div>
            ))}
          </div>
          <div className="mx-vfoot">
            {now?.steam ? (
              <div className="mx-grp">
                <div className="mx-gr">
                  <div className="mx-l">
                    {t("Skyrim updates by Steam")}
                    <small>{steamHint}</small>
                  </div>
                  <div className="mx-segc">
                    <button
                      className={now.autoUpdate !== "launch" ? "mx-on" : undefined}
                      disabled={busy !== undefined}
                      type="button"
                      onClick={() => now.autoUpdate === "launch" && void setSteam("always")}
                    >
                      {t("Always")}
                    </button>
                    <button
                      className={now.autoUpdate === "launch" ? "mx-on" : undefined}
                      disabled={busy !== undefined}
                      type="button"
                      onClick={() => now.autoUpdate !== "launch" && void setSteam("launch")}
                    >
                      {busy === "steam" ? t("Closing Steam…") : t("At launch only")}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mx-note mx-upd">
                <I name="info" />
                <div>
                  {t(
                    "This game is not installed by Steam in the bottle: nothing updates it without you. mORTEX still warns you if SkyrimSE.exe changes.",
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {selected !== undefined && (
        <Inspector>
          <div className="mx-ih">
            <div style={{ minWidth: 0 }}>
              <h3>Skyrim {selected.kept.version}</h3>
              <p>
                {t("{{when}} · {{why}}", {
                  when: dayTime(selected.kept.created, t),
                  why: why(selected.kept),
                })}
              </p>
            </div>
          </div>
          {selected.current ? (
            <div
              className={`mx-note ${selected.stats.loads < selected.stats.total ? "mx-warn" : "mx-ok"}`}
            >
              <I name={selected.stats.loads < selected.stats.total ? "info" : "check"} />
              <div>
                {selected.stats.total === selected.stats.loads
                  ? t("Version in place. SKSE and your {{count}} DLLs load with it.", {
                      count: selected.stats.total,
                      n: count(selected.stats.total),
                    })
                  : t("Version in place. {{count}} of your DLLs do not load with it.", {
                      count: selected.stats.total - selected.stats.loads,
                      n: count(selected.stats.total - selected.stats.loads),
                    })}
              </div>
            </div>
          ) : lost > 0 ? (
            <div className="mx-note mx-warn">
              <I name="info" />
              <div>
                {t(
                  "With this version, {{count}} of your SKSE DLLs would not load: they are made for {{version}}.",
                  {
                    count: lost,
                    n: count(lost),
                    version: now?.version ?? "?",
                  },
                )}
              </div>
            </div>
          ) : (
            <div className="mx-note mx-ok">
              <I name="check" />
              <div>{t("Your SKSE DLLs would load as they do now.")}</div>
            </div>
          )}
          <div className="mx-ist">{t("With this version")}</div>
          <div className="mx-kv">
            <div>
              <span>SKSE</span>
              <b>{skseLabel(selected)}</b>
            </div>
            <div>
              <span>{t("SKSE DLLs")}</span>
              <b className="mx-tnum">
                {t("{{loads}} of {{total}}", {
                  loads: selected.stats.loads,
                  total: selected.stats.total,
                })}
              </b>
            </div>
            <div>
              <span>Address Library</span>
              <b>{selected.stats.addressLibrary ? t("Present") : t("Absent")}</b>
            </div>
          </div>
          <div className="mx-ist">{t("Kept copy")}</div>
          <div className="mx-kv">
            <div>
              <span>{t("Files")}</span>
              <b className="mx-tnum">
                {count(selected.kept.files.length)} · {size(selected.totalBytes)}
              </b>
            </div>
            <div>
              <span>{t("Space used")}</span>
              <b className="mx-tnum">
                {size(selected.bytes)}
                {selected.kept.cloned && selected.current ? ` ${t("(APFS clones)")}` : ""}
              </b>
            </div>
            <div>
              <span>{t("Steam build")}</span>
              <b className="mx-tnum">{selected.kept.build ?? t("none (outside Steam)")}</b>
            </div>
            <div>
              <span>{t("Exe fingerprint")}</span>
              <b className="mx-tnum">{shortSha(selected.kept.exeSha)}</b>
            </div>
          </div>
          {!selected.current && (
            <div className="mx-acts">
              <Button
                disabled={busy !== undefined}
                icon="undo"
                primary
                onClick={() => void askRestore(api, selected.kept.id)}
              >
                {t("Put {{version}} back…", { version: selected.kept.version })}
              </Button>
              <Button
                danger
                disabled={busy !== undefined}
                onClick={() => void askDelete(selected.kept)}
              >
                {t("Delete this copy…")}
              </Button>
            </div>
          )}
        </Inspector>
      )}
    </div>
  );
};
