/**
 * Téléchargements, au balisage de la maquette validée (gabarit « dlPage ») : en cours (barre,
 * pourcentage, vitesse, pause/reprise), terminés (installer ou installé), dépôt d'archives.
 */
import { webUtils } from "electron";
import React, { type DragEvent, type FC, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import { useMainContext } from "@/contexts";
import type { IDownload } from "@/extensions/download_management/types/IDownload";
import type { IState } from "@/types/IState";
import { activeGameId } from "@/util/selectors";

import { removeDownloads } from "../engine/downloads";
import { archiveName, size, speed } from "../ui/format";
import { I } from "../ui/icons";
import { Button, FloatingMenu, PageHeader, Pill, VirtualRows, useSizeScale } from "../ui/kit";
import { usePageActive } from "./withMortexPage";

interface IRow {
  id: string;
  name: string;
  detail: string;
  state: string;
  percent: number;
  received: number;
  total: number;
  installed: boolean;
  /** horodatage en ms, pour l'ordre de la liste */
  time: number;
}

const RUNNING = new Set(["init", "started", "paused"]);

/** du plus récent au plus ancien, puis par nom */
const byRecent = (a: IRow, b: IRow) => b.time - a.time || a.name.localeCompare(b.name);

function toRow(id: string, dl: IDownload, installedArchives: Set<string>): IRow {
  const info = (dl.modInfo ?? {}) as Record<string, any>;
  // le nom de la fiche du mod, sinon celui que porte le nom de l'archive
  const name =
    [info.name ?? info.nexus?.modInfo?.name, info.version].filter(Boolean).join(" ") ||
    archiveName(dl.localPath ?? id);
  const total = dl.size ?? 0;
  const received = dl.received ?? 0;
  return {
    id,
    name,
    detail: [info.nexus?.modInfo?.name ?? info.name, total > 0 ? size(total) : undefined]
      .filter(Boolean)
      .join(" · "),
    state: dl.state,
    percent: total > 0 ? Math.min(100, Math.round((received / total) * 100)) : 0,
    received,
    total,
    installed: dl.installed !== undefined || installedArchives.has(id),
    // date du fichier sinon du début du téléchargement
    time: dl.fileTime ?? dl.startTime ?? 0,
  };
}

export const DownloadsPage: FC = () => {
  const { t } = useTranslation();
  const sizeScale = useSizeScale();
  const { api } = useMainContext();
  const gameId = useSelector(activeGameId);
  const files = useSelector((state: IState) => state.persistent.downloads.files);
  const bytesPerSec = useSelector((state: IState) => state.persistent.downloads.speed ?? 0);
  const mods = useSelector((state: IState) => state.persistent.mods[gameId]);
  const [menu, setMenu] = useState<{
    row: IRow;
    at: { x: number; y: number; alignRight?: boolean };
  }>();
  const [dragOver, setDragOver] = useState(false);
  const [clearing, setClearing] = useState<{ done: number; total: number }>();

  // La liste peut compter des dizaines de milliers de terminés : ils ne sont refaits que quand
  // leur ensemble change (pas à chaque progression d'un téléchargement), et rien n'est
  // recalculé tant que la page est masquée.
  const pageActive = usePageActive();
  const finishedCache = useRef<{ key: string; rows: IRow[] }>({ key: "", rows: [] });
  const installedArchives = useMemo(
    () =>
      new Set(
        Object.values(mods ?? {})
          .map((m) => m.archiveId)
          .filter(Boolean),
      ),
    [mods],
  );
  const { running, finished } = useMemo((): { running: IRow[]; finished: IRow[] } => {
    if (!pageActive) return { running: [], finished: finishedCache.current.rows };
    const run: IRow[] = [];
    const done: Array<[string, IDownload]> = [];
    let last = 0;
    let installed = 0;
    for (const [id, dl] of Object.entries(files ?? {})) {
      if (!(dl.game ?? []).includes(gameId)) continue;
      if (RUNNING.has(dl.state)) run.push(toRow(id, dl, installedArchives));
      else if (dl.state === "finished") {
        done.push([id, dl]);
        last = Math.max(last, dl.fileTime ?? dl.startTime ?? 0);
        if (dl.installed !== undefined || installedArchives.has(id)) installed += 1;
      }
    }
    const key = `${gameId}|${done.length}|${last}|${installed}`;
    if (key !== finishedCache.current.key) {
      finishedCache.current = {
        key,
        rows: done.map(([id, dl]) => toRow(id, dl, installedArchives)).sort(byRecent),
      };
    }
    return { running: run.sort(byRecent), finished: finishedCache.current.rows };
  }, [files, gameId, installedArchives, pageActive]);

  const active = running.filter((r) => r.state !== "paused");

  const remaining = (r: IRow) => {
    if (r.state === "paused") return t("paused");
    if (r.received === 0 || bytesPerSec <= 0) return t("waiting");
    const minutes = Math.max(1, Math.round((r.total - r.received) / bytesPerSec / 60));
    return `${speed(bytesPerSec / Math.max(1, active.length))} · ${t("{{count}} min", { count: minutes })}`;
  };

  const install = (r: IRow) =>
    api.events.emit("start-install-download", r.id, undefined, undefined);
  const pause = (r: IRow) => api.events.emit("pause-download", r.id);
  const resume = (r: IRow) => api.events.emit("resume-download", r.id, () => undefined);

  const askRemove = async (list: IRow[]) => {
    if (list.length === 0) return;
    const result = await api.showDialog(
      "question",
      t("Delete {{count}} archives?", { count: list.length }),
      {
        text: t(
          "The downloaded files are deleted from the disk. Installed mods do not change, but installing them again means downloading again.",
        ),
      },
      [{ label: t("Cancel"), default: true }, { label: t("Delete") }],
    );
    if (result.action !== t("Delete")) return;
    setClearing({ done: 0, total: list.length });
    try {
      await removeDownloads(
        api,
        list.map((r) => r.id),
        (done, total) => setClearing({ done, total }),
      );
    } finally {
      setClearing(undefined);
    }
  };

  const onDrop = (evt: DragEvent) => {
    evt.preventDefault();
    setDragOver(false);
    const paths = Array.from(evt.dataTransfer.files)
      .map((f) => webUtils.getPathForFile(f))
      .filter((p) => p.length > 0);
    if (paths.length > 0) api.events.emit("import-downloads", paths);
  };

  // un lien collé (⌘V) hors d'un champ : nxm:// se télécharge, un lien web s'ouvre dans le navigateur intégré
  useEffect(() => {
    const onPaste = (evt: ClipboardEvent) => {
      const target = evt.target;
      if (target instanceof HTMLElement && target.closest("input, textarea")) return;
      const text = evt.clipboardData?.getData("text").trim() ?? "";
      if (/^nxm:\/\/\S+$/i.test(text))
        api.events.emit("start-download", [text], {}, undefined, () => null);
      else if (/^https?:\/\/\S+$/i.test(text))
        api.events.emit("browse-download-url", text, () => null);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [api]);

  const sub = [
    t("{{count}} in progress", { count: running.length, n: running.length.toLocaleString() }),
    active.length > 0 ? speed(bytesPerSec) : undefined,
    t("{{count}} finished", { count: finished.length, n: finished.length.toLocaleString() }),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mx-page mx-own">
      <PageHeader sub={sub} title={t("Downloads")}>
        <Button disabled={active.length === 0} icon="pause" onClick={() => active.forEach(pause)}>
          {t("Pause all")}
        </Button>
        <Button
          disabled={clearing !== undefined || finished.every((r) => !r.installed)}
          onClick={() => void askRemove(finished.filter((r) => r.installed))}
        >
          {clearing === undefined
            ? t("Clear the finished")
            : t("Deleting… {{done}} of {{total}}", {
                done: clearing.done.toLocaleString(),
                total: clearing.total.toLocaleString(),
              })}
        </Button>
      </PageHeader>

      <div className="mx-tbl">
        {/* les terminés peuvent se compter par dizaines de milliers : seules les lignes
            visibles sont dessinées */}
        <VirtualRows
          head={
            <>
              <div className="mx-dsec">{t("In progress")}</div>
              {running.length === 0 && (
                <div className="mx-tr mx-tall">
                  <span className="mx-muted">{t("No download in progress.")}</span>
                </div>
              )}
              {running.map((r, index) => (
                <div
                  key={r.id}
                  className={
                    index % 2 === 1 ? "mx-tr mx-tall mx-cdl mx-odd" : "mx-tr mx-tall mx-cdl"
                  }
                >
                  <div className="mx-t2">
                    <span className="mx-nm">{r.name}</span>
                    <small className="mx-nm">{r.detail}</small>
                  </div>
                  <div>
                    {r.received > 0 ? (
                      <div className="mx-prog mx-s">
                        <i style={{ width: `${r.percent}%` }} />
                      </div>
                    ) : (
                      <span className="mx-muted">—</span>
                    )}
                  </div>
                  <span className="mx-muted mx-tnum mx-nm">
                    {r.received > 0 ? `${r.percent} %` : ""}
                  </span>
                  <span className="mx-muted mx-nm">{remaining(r)}</span>
                  <button
                    aria-label={r.state === "paused" ? t("Resume") : t("Pause")}
                    className="mx-ibtn mx-rowib"
                    title={r.state === "paused" ? t("Resume") : t("Pause")}
                    type="button"
                    onClick={() => (r.state === "paused" ? resume(r) : pause(r))}
                  >
                    <I name={r.state === "paused" ? "play" : "pause"} />
                  </button>
                </div>
              ))}
              <div className="mx-dsec">{t("Finished downloads")}</div>
            </>
          }
          items={finished}
          renderRow={(r, index) => (
            <div
              key={r.id}
              className={index % 2 === 1 ? "mx-tr mx-tall mx-cdl mx-odd" : "mx-tr mx-tall mx-cdl"}
            >
              <div className="mx-t2">
                <span className="mx-nm">{r.name}</span>
                <small className="mx-nm">{r.detail}</small>
              </div>
              <span />
              <span />
              {r.installed ? (
                <Pill icon="check" kind="ok">
                  {t("Installed")}
                </Pill>
              ) : (
                <Button className="mx-rowbtn" onClick={() => install(r)}>
                  {t("Install")}
                </Button>
              )}
              <button
                aria-label={t("More")}
                className="mx-ibtn mx-rowib"
                type="button"
                onClick={(evt) => {
                  const box = evt.currentTarget.getBoundingClientRect();
                  setMenu({ row: r, at: { x: box.right, y: box.bottom + 4, alignRight: true } });
                }}
              >
                <I name="more" />
              </button>
            </div>
          )}
          rowHeight={56 * sizeScale}
        />
      </div>

      <div
        className={`mx-drop${dragOver ? " mx-over" : ""}`}
        onDragLeave={() => setDragOver(false)}
        onDragOver={(evt) => {
          evt.preventDefault();
          setDragOver(true);
        }}
        onDrop={onDrop}
      >
        <I name="down" />
        <span>{t("Paste an nxm:// link or drop an archive here to download or install it.")}</span>
      </div>

      {menu !== undefined && (
        <FloatingMenu
          at={menu.at}
          items={[
            ...(menu.row.installed
              ? []
              : [{ label: t("Install"), onSelect: () => install(menu.row) }]),
            {
              label: t("Delete the archive…"),
              danger: true,
              onSelect: () => void askRemove([menu.row]),
            },
          ]}
          onClose={() => setMenu(undefined)}
        />
      )}
    </div>
  );
};
