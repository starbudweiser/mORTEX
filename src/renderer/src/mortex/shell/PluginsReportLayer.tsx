/**
 * Maquette plugins-rapport : la feuille « Le jeu a décoché N plugins » à la fin d'une partie, et
 * les feuilles du rapport de problème (contenu, puis rapport prêt).
 */
import { shell } from "electron";
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { useMainContext } from "@/contexts";

import { type IUncheckedRequest, subscribeUnchecked } from "../engine/plugins/uncheckedGuard";
import { freezeLogs, type IFreezeLogs } from "../engine/report/freeze";
import {
  collectParts,
  createReport,
  type IReportPart,
  type IReportResult,
  type ReportPart,
} from "../engine/report/problemReport";
import { ago, count, size } from "../ui/format";
import { I } from "../ui/icons";
import { Button } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";

export const OPEN_REPORT_EVENT = "mortex-open-report";
export const openReportSheet = () => window.dispatchEvent(new Event(OPEN_REPORT_EVENT));
const OPEN_FREEZE_EVENT = "mortex-open-freeze";
export const openFreezeSheet = () => window.dispatchEvent(new Event(OPEN_FREEZE_EVENT));

const FreezeSheet: FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const [data, setData] = useState<IFreezeLogs | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void freezeLogs(api).then(
      (d) => (d === undefined ? setFailed(true) : setData(d)),
      () => setFailed(true),
    );
  }, [api]);
  const title = t("The game froze?");
  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={onClose} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome onClose={onClose} />
        <h3>{title}</h3>
        <p className="mx-help">
          {data !== undefined && data.since === undefined
            ? t(
                "A freeze leaves no crash log. No game was started from mORTEX yet: these are the most recent logs.",
              )
            : t(
                "A freeze leaves no crash log. These are the last lines written during your last game: the last one often names the guilty mod or script.",
              )}
        </p>
        {data === undefined ? (
          <p className="mx-small">{failed ? t("No log found.") : t("Looking for the files…")}</p>
        ) : data.logs.length === 0 ? (
          <p className="mx-small">{t("No log was written during your last game.")}</p>
        ) : (
          <div className="mx-plist">
            {data.logs.map((l) => (
              <div key={l.path}>
                <b>{l.name}</b>
                <span>{ago(l.mtime, t)}</span>
                <small className="mx-log">{l.lines.join("\n")}</small>
              </div>
            ))}
          </div>
        )}
        {data !== undefined && !data.papyrus && (
          <div className="mx-note mx-warn">
            <I name="info" />
            <div>
              {t(
                "No Papyrus log. To see scripts next time, set bEnableLogging=1 under [Papyrus] in the settings editor.",
              )}
            </div>
          </div>
        )}
        <div className="mx-foot mx-even">
          <Button onClick={onClose}>{t("Close")}</Button>
          <Button
            icon="down"
            primary
            onClick={() => {
              onClose();
              openReportSheet();
            }}
          >
            {t("Prepare a report…")}
          </Button>
        </div>
      </div>
    </div>
  );
};

const UncheckedSheet: FC<{ request: IUncheckedRequest }> = ({ request }) => {
  const { t } = useTranslation();
  const n = request.plugins.length;
  const close = () => request.resolve("close");
  const title = t("The game unchecked {{count}} plugins", { count: n });
  const time = (ms: number) =>
    new Date(ms).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  const stuck = request.plugins.filter((p) => p.reason.kind !== "unknown").length;
  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={close} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome onClose={close} />
        <h3>{title}</h3>
        <p className="mx-help">
          {t(
            "They were checked when you started the game at {{start}}, and are no longer since it ended at {{end}}.",
            { start: time(request.started), end: time(request.ended) },
          )}
        </p>
        <div className="mx-plist">
          {request.plugins.map((p) => (
            <div key={p.name}>
              <b>{p.name}</b>
              <span />
              <small>
                {p.reason.kind === "missingMaster"
                  ? t("Its master {{master}} is missing from the game.", {
                      master: p.reason.master,
                    })
                  : p.reason.kind === "disabledMaster"
                    ? t("Its master {{master}} is unchecked.", { master: p.reason.master })
                    : t(
                        "Unknown reason: its masters are present. The game may have found it damaged.",
                      )}
              </small>
            </div>
          ))}
        </div>
        {stuck > 0 && (
          <div className="mx-note mx-warn">
            <I name="info" />
            <div>
              {t(
                "Checking them again is not enough for {{count}} of them: without their master, the game will uncheck them at the next game.",
                { count: stuck, n: count(stuck) },
              )}
            </div>
          </div>
        )}
        <div className="mx-foot mx-even">
          <Button icon="list" onClick={() => request.resolve("plugins")}>
            {t("Show in Plugins")}
          </Button>
          <Button icon="undo" primary onClick={() => request.resolve("recheck")}>
            {t("Check the {{count}} again", { count: n })}
          </Button>
        </div>
      </div>
    </div>
  );
};

const PART_LABEL: Record<ReportPart, string> = {
  loadOrder: "Plugin load order",
  mods: "Mod list",
  skseLogs: "SKSE logs",
  crashes: "Latest crashes",
  bottle: "Bottle state",
  ini: "Game settings",
};

const ReportSheet: FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const [parts, setParts] = useState<IReportPart[] | undefined>(undefined);
  const [chosen, setChosen] = useState<Set<ReportPart>>(new Set());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<IReportResult | undefined>(undefined);

  useEffect(() => {
    void collectParts(api).then((p) => {
      setParts(p);
      setChosen(new Set(p.filter((x) => x.defaultOn).map((x) => x.id)));
    });
  }, [api]);

  const describe = (p: IReportPart): string => {
    switch (p.id) {
      case "loadOrder":
        return t("plugins.txt and loadorder.txt, {{count}} plugins", {
          count: p.info.plugins ?? 0,
        });
      case "mods":
        return t("{{count}} enabled mods, versions and Nexus ids", { count: p.info.mods ?? 0 });
      case "skseLogs":
        return (p.info.stray ?? 0) > 0
          ? t("{{count}} logs, of which {{stray}} lost in My Games/Skyrim.INI", {
              count: p.info.logs ?? 0,
              stray: p.info.stray,
            })
          : t("{{count}} logs", { count: p.info.logs ?? 0 });
      case "crashes":
        return t("{{count}} Crash Logger logs and the sKYCRASH analysis", {
          count: p.info.logs ?? 0,
        });
      case "bottle":
        return t("CrossOver, DXMT, versions of the game and of SKSE");
      default:
        return t("{{count}} INI files", { count: p.info.files ?? 0 });
    }
  };

  const create = async () => {
    if (parts === undefined) return;
    setBusy(true);
    try {
      setResult(await createReport(api, parts, chosen));
    } catch (err) {
      api.showErrorNotification?.(t("Could not create the report"), err, { allowReport: false });
    } finally {
      setBusy(false);
    }
  };

  const title = result !== undefined ? t("Report ready") : t("Prepare a problem report");
  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={busy ? undefined : onClose} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome disabled={busy} onClose={onClose} />
        <h3>{title}</h3>
        {result === undefined ? (
          <>
            <p className="mx-help">
              {t(
                "A zipped folder to attach to your request for help (Discord, Nexus). mORTEX sends it nowhere: you read it first.",
              )}
            </p>
            {parts === undefined ? (
              <p className="mx-small">{t("Looking for the files…")}</p>
            ) : (
              <div className="mx-inc">
                {parts.map((p) => (
                  <label key={p.id}>
                    <input
                      checked={chosen.has(p.id)}
                      type="checkbox"
                      onChange={(evt) => {
                        const on = evt.currentTarget.checked;
                        setChosen((prev) => {
                          const next = new Set(prev);
                          if (on) next.add(p.id);
                          else next.delete(p.id);
                          return next;
                        });
                      }}
                    />
                    <div>
                      {t(PART_LABEL[p.id])}
                      <small>{describe(p)}</small>
                    </div>
                    <span>{size(p.bytes)}</span>
                  </label>
                ))}
              </div>
            )}
            <div className="mx-note mx-ok">
              <I name="lock" />
              <div>
                {t("Personal paths are masked: your user name and the names of your disks.")}
              </div>
            </div>
            <div className="mx-foot mx-even">
              <Button disabled={busy} onClick={onClose}>
                {t("Cancel")}
              </Button>
              <Button
                disabled={busy || parts === undefined || chosen.size === 0}
                icon="down"
                primary
                onClick={() => void create()}
              >
                {busy ? t("Creating…") : t("Create the report")}
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="mx-help">
              {t("{{name}} · {{size}} · in Downloads.", {
                name: result.zip.slice(result.zip.lastIndexOf("/") + 1),
                size: size(result.bytes),
              })}
            </p>
            {result.sample !== undefined && (
              <>
                <div className="mx-ist">{t("Example of a masked path")}</div>
                <div className="mx-mask">{result.sample}</div>
              </>
            )}
            <div className="mx-kv">
              <div>
                <span>{t("Files")}</span>
                <b className="mx-tnum">{count(result.files)}</b>
              </div>
              <div>
                <span>{t("Masked paths")}</span>
                <b className="mx-tnum">{count(result.masked)}</b>
              </div>
            </div>
            <div className="mx-foot mx-even">
              <Button onClick={onClose}>{t("Close")}</Button>
              <Button icon="ext" primary onClick={() => shell.showItemInFolder(result.zip)}>
                {t("Show in Finder")}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const PluginsReportLayer: FC = () => {
  const [unchecked, setUnchecked] = useState<IUncheckedRequest | undefined>(undefined);
  const [report, setReport] = useState(false);
  const [freeze, setFreeze] = useState(false);
  useEffect(() => {
    const open = () => setFreeze(true);
    window.addEventListener(OPEN_FREEZE_EVENT, open);
    return () => window.removeEventListener(OPEN_FREEZE_EVENT, open);
  }, []);
  useEffect(() => subscribeUnchecked(setUnchecked), []);
  useEffect(() => {
    const open = () => setReport(true);
    window.addEventListener(OPEN_REPORT_EVENT, open);
    return () => window.removeEventListener(OPEN_REPORT_EVENT, open);
  }, []);
  return (
    <>
      {unchecked !== undefined && <UncheckedSheet request={unchecked} />}
      {report && <ReportSheet onClose={() => setReport(false)} />}
      {freeze && <FreezeSheet onClose={() => setFreeze(false)} />}
    </>
  );
};
