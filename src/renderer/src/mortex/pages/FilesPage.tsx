/**
 * Fichiers (variante A de la maquette fichiers) : l'arbre des dossiers tels que le jeu les voit,
 * la liste du dossier ou les résultats de la recherche, et à droite qui fournit le fichier et
 * qui il écarte, avec l'aperçu Quick Look et l'extraction.
 */
import { shell } from "electron";
import React, { type FC, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { setOpenMainPage } from "@/actions/session";
import { useMainContext } from "@/contexts";
import { activeGameId } from "@/util/selectors";

import { runCheck, stopCheck } from "../engine/files/checkRun";
import {
  type FileFilter,
  type IFileEntry,
  type IFileIndex,
  matchesFilter,
  searchFiles,
} from "../engine/files/fileIndex";
import {
  type ExtractTarget,
  extractFile,
  fileDetail,
  fileIndex,
  type IFileDetail,
  previewFile,
  sourceLabel,
} from "../engine/files/filesApi";
import { requestModSelection } from "../engine/modSelection";
import { Inspector } from "../shell/inspector";
import { count, size } from "../ui/format";
import { I } from "../ui/icons";
import {
  Button,
  PageHeader,
  Pill,
  SearchField,
  Segmented,
  useSizeScale,
  VirtualRows,
} from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";
import { FilesDamaged, useCheckState, useDamagedRequest } from "./FilesDamaged";
import { FilesWeight } from "./FilesWeight";
import { usePageActive } from "./withMortexPage";

const DEFAULT_DIR = "textures";

type PageFilter = FileFilter | "damaged" | "weight";

const parentOf = (key: string) => (key.includes("/") ? key.slice(0, key.lastIndexOf("/")) : "");
const baseName = (p: string) => p.slice(p.lastIndexOf("/") + 1);
const dirName = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "Data");

export const FilesPage: FC = () => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const dispatch = useDispatch();
  const gameId = useSelector(activeGameId);
  const scale = useSizeScale();
  const [index, setIndex] = useState<IFileIndex | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PageFilter>("all");
  const damaged = filter === "damaged";
  const weighing = filter === "weight";
  const listFilter: FileFilter = filter === "damaged" || filter === "weight" ? "all" : filter;
  const check = useCheckState();
  const openDamaged = useCallback(() => {
    setFilter("damaged");
    setQuery("");
  }, []);
  useDamagedRequest(openDamaged);
  const [dir, setDir] = useState<string>(DEFAULT_DIR);
  const [open, setOpen] = useState<Set<string>>(new Set([DEFAULT_DIR]));
  const [selectedKey, setSelectedKey] = useState<string | undefined>(undefined);
  const [detail, setDetail] = useState<IFileDetail | undefined>(undefined);
  const [extracting, setExtracting] = useState<IFileEntry | undefined>(undefined);
  const [tick, setTick] = useState(0);
  const active = usePageActive();

  useEffect(() => {
    // page cachée : l'index sera relu quand on y reviendra
    if (!active) return undefined;
    let live = true;
    setError(undefined);
    void fileIndex(api)
      ?.then((idx) => {
        if (!live) return;
        setIndex(idx);
        if (!idx.dirs.has(DEFAULT_DIR)) setDir("");
      })
      .catch(
        (err: unknown) =>
          live && setError(err instanceof Error ? err.message : JSON.stringify(err)),
      );
    return () => {
      live = false;
    };
  }, [api, gameId, tick, active]);

  // après un déploiement, l'extension a vidé l'index : on le relit
  useEffect(() => {
    const reload = () => setTimeout(() => setTick((n) => n + 1), 500);
    api.events.on("did-deploy", reload);
    return () => {
      api.events.removeListener("did-deploy", reload);
    };
  }, [api]);

  const searching = query.trim().length >= 2;
  const result = useMemo(() => {
    if (index === undefined) return { rows: [] as IFileEntry[], total: 0, ms: 0 };
    if (searching) {
      const t0 = performance.now();
      const { hits, total } = searchFiles(index, query, listFilter);
      return { rows: hits, total, ms: performance.now() - t0 };
    }
    const node = index.dirs.get(dir);
    const rows = (node?.files ?? []).filter((f) => matchesFilter(f, listFilter));
    return { rows, total: rows.length, ms: 0 };
  }, [index, searching, query, listFilter, dir]);

  const selected =
    result.rows.find((f) => f.key === selectedKey) ??
    (selectedKey === undefined ? result.rows[0] : undefined);

  useEffect(() => {
    setDetail(undefined);
    if (selected === undefined) return undefined;
    let live = true;
    void fileDetail(api, selected).then((d) => live && setDetail(d));
    return () => {
      live = false;
    };
  }, [api, selected]);

  const label = (f: IFileEntry, i = 0) => sourceLabel(api, f.sources[i], t);
  const where = (f: IFileEntry, i = 0) => {
    const s = f.sources[i];
    return s.kind === "bsa" ? (s.archive ?? "") : t("Loose file");
  };

  const toggle = (key: string) => {
    setDir(key);
    setQuery("");
    setSelectedKey(undefined);
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key) && dir === key) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // l'arbre : dossiers de premier niveau, et les enfants des dossiers ouverts
  const treeRows = useMemo(() => {
    if (index === undefined) return [];
    const out: Array<{ key: string; depth: number }> = [];
    const visit = (key: string, depth: number) => {
      for (const child of index.dirs.get(key)?.dirs ?? []) {
        out.push({ key: child, depth });
        if (open.has(child)) visit(child, depth + 1);
      }
    };
    visit("", 0);
    return out;
  }, [index, open]);

  // depuis « Abîmés » : ouvrir le dossier du fichier et le choisir
  const showFile = (relPath: string) => {
    const key = relPath.toLowerCase();
    const parent = parentOf(key);
    setFilter("all");
    setQuery("");
    setDir(parent);
    setSelectedKey(key);
    setOpen((prev) => {
      const next = new Set(prev);
      for (let k = parent; k !== ""; k = parentOf(k)) next.add(k);
      return next;
    });
  };

  const showMod = (modId: string) => {
    requestModSelection(modId);
    dispatch(setOpenMainPage("Mods", false));
  };

  const crumbs =
    dir === "" ? ["Data"] : ["Data", ...(index?.dirs.get(dir) ? pathNames(index, dir) : [])];

  const sub =
    index === undefined
      ? t("Reading the game's files…")
      : t("{{count}} files seen by the game · {{conflicts}} in conflict", {
          count: index.files.length,
          n: count(index.files.length),
          conflicts: count(index.conflicts),
        });

  const rowH = 56 * scale;

  return (
    <div
      className="mx-page mx-own mx-files"
      style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
    >
      <PageHeader sub={sub} title={t("Files")}>
        {damaged &&
          (check.running ? (
            <Button icon="x" onClick={() => stopCheck()}>
              {t("Stop")}
            </Button>
          ) : (
            <Button icon="refresh" onClick={() => void runCheck(api)}>
              {t("Check again")}
            </Button>
          ))}
      </PageHeader>
      <div className="mx-tb">
        <SearchField
          placeholder={t("Search a file or a path")}
          value={query}
          onChange={(v) => {
            setQuery(v);
            setSelectedKey(undefined);
          }}
        />
        <Segmented<PageFilter>
          items={[
            { key: "all", label: t("All") },
            { key: "loose", label: t("Loose") },
            { key: "bsa", label: t("In an archive") },
            { key: "conflict", label: t("In conflict") },
            {
              key: "damaged",
              label: t("Damaged"),
              count:
                check.finished !== undefined || check.running ? check.issues.length : undefined,
            },
            { key: "weight", label: t("Weight") },
          ]}
          value={filter}
          onChange={(k) => {
            setFilter(k);
            setSelectedKey(undefined);
          }}
        />
      </div>

      {damaged ? (
        <FilesDamaged onShowFile={showFile} />
      ) : weighing ? (
        <FilesWeight onShowFile={showFile} />
      ) : error !== undefined ? (
        <div className="mx-drop">
          <I name="warn" />
          <span>{t("The game's files could not be read: {{error}}", { error })}</span>
        </div>
      ) : index === undefined ? (
        <div className="mx-drop">
          <I name="refresh" />
          <span>{t("Reading the loose files and the index of each archive…")}</span>
        </div>
      ) : (
        <div className="mx-fsplit">
          <nav className="mx-tree mx-scroll" aria-label={t("Folders")}>
            {treeRows.map(({ key, depth }) => {
              const node = index.dirs.get(key)!;
              return (
                <button
                  key={key}
                  className={key === dir && !searching ? "mx-on" : undefined}
                  style={{ paddingLeft: 8 + depth * 14 }}
                  title={node.name}
                  type="button"
                  onClick={() => toggle(key)}
                >
                  <I name={node.dirs.length > 0 && open.has(key) ? "chev" : "folder"} />
                  <span>{node.name}</span>
                  <em>{count(node.total)}</em>
                </button>
              );
            })}
          </nav>
          <div className="mx-fmain">
            <div className="mx-crumb">
              {searching ? (
                <span className="mx-hit">
                  {t("{{count}} files found for “{{query}}” in {{ms}} ms", {
                    count: result.total,
                    n: count(result.total),
                    query: query.trim(),
                    ms: Math.max(1, Math.round(result.ms)),
                  })}
                  {result.total > result.rows.length &&
                    ` · ${t("first {{count}} shown", { count: result.rows.length })}`}
                </span>
              ) : (
                <>
                  {crumbs.slice(0, -1).join(" › ")}
                  {crumbs.length > 1 && " › "}
                  <b>{crumbs[crumbs.length - 1]}</b>
                  {" · "}
                  {t("{{count}} files here", { count: result.total, n: count(result.total) })}
                </>
              )}
            </div>
            <div className="mx-tbl">
              <div className="mx-th mx-fgc">
                <span>{t("File")}</span>
                <span>{t("Provided by")}</span>
                <span>{t("Sources")}</span>
              </div>
              {result.rows.length === 0 ? (
                <div className="mx-empty mx-fnone">
                  <b>
                    {searching
                      ? t("No file is called “{{query}}”", { query: query.trim() })
                      : t("No file here with this filter")}
                  </b>
                  <span className="mx-small">
                    {t(
                      "Neither in the enabled mods nor in the archives loaded by your plugins. Disabled mods are not searched.",
                    )}
                  </span>
                </div>
              ) : (
                <VirtualRows
                  items={result.rows}
                  renderRow={(f, i) => (
                    <div
                      key={f.key}
                      className={`mx-tr mx-tall mx-fgc${i % 2 ? " mx-odd" : ""}${f.key === selected?.key ? " mx-on" : ""}`}
                      style={{ height: rowH }}
                      title={f.path}
                      onClick={() => setSelectedKey(f.key)}
                    >
                      <div className="mx-t2">
                        <span className="mx-nm">{baseName(f.path)}</span>
                        <small className="mx-nm">{searching ? dirName(f.path) : where(f)}</small>
                      </div>
                      <div className="mx-t2">
                        <span className="mx-nm">{label(f)}</span>
                        <small className="mx-nm">{searching ? where(f) : ""}</small>
                      </div>
                      <span>
                        {f.sources.length > 1 ? (
                          <span title={t("{{count}} sources", { count: f.sources.length })}>
                            <Pill icon="warn" kind="conf">
                              {String(f.sources.length)}
                            </Pill>
                          </span>
                        ) : (
                          <span className="mx-muted mx-tnum">1</span>
                        )}
                      </span>
                    </div>
                  )}
                  rowHeight={rowH}
                  scrollToIndex={selected !== undefined ? result.rows.indexOf(selected) : undefined}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {!damaged && !weighing && selected !== undefined && (
        <Inspector>
          <div className="mx-ih">
            <span className="mx-tile mx-lg">
              <I name="file" />
            </span>
            <div style={{ minWidth: 0 }}>
              <h3 className="mx-fname" title={baseName(selected.path)}>
                {baseName(selected.path)}
              </h3>
              <p className="mx-nm" title={dirName(selected.path)}>
                {dirName(selected.path)}
              </p>
            </div>
          </div>
          <div className="mx-kv">
            {detail?.format !== undefined && (
              <div>
                <span>{t("Format")}</span>
                <b>{detail.format}</b>
              </div>
            )}
            <div>
              <span>{t("Size")}</span>
              <b className="mx-tnum">{detail?.size !== undefined ? size(detail.size) : "…"}</b>
            </div>
            {detail?.blocks !== undefined && (
              <div>
                <span>{t("Detail")}</span>
                <b>{t("{{count}} blocks", { count: detail.blocks })}</b>
              </div>
            )}
            {detail?.detail !== undefined && (
              <div>
                <span>{t("Detail")}</span>
                <b>{detail.detail}</b>
              </div>
            )}
          </div>
          <div className="mx-ist">{t("Who provides it")}</div>
          <div className="mx-srcs">
            {selected.sources.map((s, i) => (
              <div
                key={`${s.kind}-${s.modId ?? ""}-${s.archive ?? ""}-${i}`}
                className={i === 0 ? "mx-provider mx-win1" : "mx-provider"}
              >
                <I name={i === 0 ? "check" : s.kind === "bsa" ? "box" : "file"} />
                <div>
                  <b>{label(selected, i)}</b>
                  <small>
                    {where(selected, i)}
                    {s.kind === "bsa" && s.size !== undefined ? ` · ${size(s.size)}` : ""}
                  </small>
                </div>
                <span>{i === 0 ? t("wins") : t("overridden")}</span>
              </div>
            ))}
          </div>
          {selected.sources.length > 1 && (
            <p className="mx-small mx-fnote">
              {t(
                "Loose files come before archives, and an archive comes after the one of a plugin lower in the load order.",
              )}
            </p>
          )}
          <div className="mx-acts">
            <Button
              icon="eye"
              primary
              onClick={() => void previewFile(api, selected).catch(() => undefined)}
            >
              {t("Preview")}
            </Button>
            <Button icon="down" onClick={() => setExtracting(selected)}>
              {t("Extract…")}
            </Button>
            {selected.sources[0].modId !== undefined && (
              <Button icon="ext" onClick={() => showMod(selected.sources[0].modId!)}>
                {t("Show the mod")}
              </Button>
            )}
          </div>
        </Inspector>
      )}

      {extracting !== undefined && (
        <ExtractSheet
          file={extracting}
          from={where(extracting)}
          mod={label(extracting)}
          onClose={() => setExtracting(undefined)}
          onExtract={async (target, png) => {
            setExtracting(undefined);
            try {
              const res = await extractFile(api, extracting, target, png);
              api.sendNotification?.({
                type: "success",
                title: t("{{file}} extracted", { file: baseName(extracting.path) }),
                message:
                  target === "mod"
                    ? res.createdMod
                      ? t("In the new mod “Extracted files”, disabled until you enable it.")
                      : t("In the mod “Extracted files”.")
                    : res.where,
                displayMS: 6000,
                actions: [
                  {
                    title: t("Show in Finder"),
                    action: () =>
                      shell.showItemInFolder(
                        res.png ?? `${res.where}/${baseName(extracting.path)}`,
                      ),
                  },
                ],
              });
            } catch (err) {
              api.showErrorNotification?.(t("Could not extract the file"), err, {
                allowReport: false,
              });
            }
          }}
        />
      )}
    </div>
  );
};

/** noms des dossiers du chemin `key`, avec leur casse d'origine */
function pathNames(index: IFileIndex, key: string): string[] {
  const out: string[] = [];
  for (let k = key; k !== ""; k = parentOf(k)) out.unshift(index.dirs.get(k)?.name ?? baseName(k));
  return out;
}

const ExtractSheet: FC<{
  file: IFileEntry;
  from: string;
  mod: string;
  onClose: () => void;
  onExtract: (target: ExtractTarget, png: boolean) => void;
}> = ({ file, from, mod, onClose, onExtract }) => {
  const { t } = useTranslation();
  const [target, setTarget] = useState<ExtractTarget>("mod");
  const [png, setPng] = useState(false);
  const title = t("Extract {{file}}", { file: baseName(file.path) });
  const isDds = file.key.endsWith(".dds");
  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={onClose} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome onClose={onClose} />
        <h3>{title}</h3>
        <p className="mx-help">
          {file.sources[0]?.kind === "bsa"
            ? t("From {{from}} (mod {{mod}}). The archive and the mod do not change.", {
                from,
                mod,
              })
            : t("Loose file of the mod {{mod}}. The mod does not change.", { mod })}
        </p>
        <div className="mx-radio">
          {(
            [
              [
                "mod",
                t("Into a new mod “Extracted files”"),
                t("Disabled until you enable it. The path {{dir}} is kept, so the game finds it.", {
                  dir: dirName(file.path),
                }),
              ],
              [
                "folder",
                t("Into a folder on the Mac"),
                t("Downloads, in “mORTEX - fichiers extraits”. The path is kept in subfolders."),
              ],
            ] as Array<[ExtractTarget, string, string]>
          ).map(([k, head, help]) => (
            <label key={k} className={target === k ? "mx-on" : undefined}>
              <input
                checked={target === k}
                name="mx-extract"
                type="radio"
                onChange={() => setTarget(k)}
              />
              <div>
                {head}
                <small>{help}</small>
              </div>
            </label>
          ))}
        </div>
        {isDds && (
          <label className="mx-chkrow">
            <input
              checked={png}
              type="checkbox"
              onChange={(evt) => setPng(evt.currentTarget.checked)}
            />
            {t("Also convert the DDS to PNG next to it")}
          </label>
        )}
        <div className="mx-foot mx-even">
          <Button onClick={onClose}>{t("Cancel")}</Button>
          <Button icon="down" primary onClick={() => onExtract(target, png)}>
            {t("Extract")}
          </Button>
        </div>
      </div>
    </div>
  );
};
