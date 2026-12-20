/**
 * Sauvegardes de la partie, dans la nouvelle interface : une ligne par sauvegarde avec sa
 * capture d'écran, son personnage, sa date et son temps de jeu ; le détail à droite montre la
 * capture en grand, les plugins utilisés (ceux qui manquent sont signalés) et les actions
 * (restaurer les plugins, supprimer). L'import depuis un autre profil reprend les gestes de
 * Vortex : copier ou déplacer, un fichier ou tout le profil. La page reçoit de l'extension
 * d'origine les mêmes rappels que l'ancienne ; ils font tout le travail sur les fichiers.
 */
import { shell } from "electron";
import type { TFunction } from "i18next";
import React, { type FC, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import { useMainContext } from "@/contexts";
import { activeProfile } from "@/extensions/profile_management/selectors";
import type { IState } from "@/types/IState";

import { Inspector } from "../shell/inspector";
import { count, dayTime, size } from "../ui/format";
import { I } from "../ui/icons";
import { Button, FloatingMenu, PageHeader, VirtualRows, useSizeScale } from "../ui/kit";
import { usePageActive } from "./withMortexPage";

/** Une sauvegarde telle que l'extension la fournit (`session.saves.saves`). */
interface ISave {
  id: string;
  filePath: string;
  fileSize: number;
  attributes: { [id: string]: any };
}

interface IProps {
  onRefresh: () => void;
  onLoadSaves: (profileId: string) => Promise<ISave[]>;
  onRestorePlugins: (save: ISave) => Promise<void>;
  onRemoveSavegames: (profileId: string | undefined, ids: string[]) => Promise<void>;
  onTransferSavegames: (
    profileId: string,
    fileNames: string[],
    keepSource: boolean,
  ) => Promise<{ errors: string[]; allowReport: boolean }>;
  getInstalledPlugins: () => Promise<string[]>;
  getScreenshot: (id: string) => Uint8ClampedArray | undefined;
  loadScreenshot: (save: ISave) => Promise<void>;
}

const created = (save: ISave): number => {
  const time = new Date(save.attributes.creationtime).getTime();
  return Number.isNaN(time) ? 0 : time;
};

/** Durée de jeu : « 42 h 15 » ; l'extension la donne déjà en texte (« 42:15:03 » ou « 42h 15m »). */
const playTime = (save: ISave): string => {
  const raw = save.attributes.playTime;
  return typeof raw === "string" && raw.length > 0 && raw !== "N/A" ? raw : "–";
};

const unreadable = (save: ISave): boolean => save.attributes.corrupted === true;

/** Un fichier illisible n'a ni personnage ni niveau : le nom du fichier le désigne. */
const heading = (save: ISave, t: TFunction): string =>
  unreadable(save)
    ? t("Unreadable savegame")
    : String(save.attributes.name ?? t("Unknown character"));

const subline = (save: ISave, t: TFunction): string =>
  unreadable(save)
    ? String(save.attributes.filename ?? save.id)
    : [
        save.attributes.level !== undefined
          ? t("Level {{level}}", { level: save.attributes.level })
          : undefined,
        save.attributes.location !== "N/A" ? save.attributes.location : undefined,
      ]
        .filter(Boolean)
        .join(" · ");

/** Capture d'écran : lue à la demande (la ligne n'existe que si elle est visible) puis dessinée. */
const loading = new Set<string>();
const Shot: FC<{
  save: ISave;
  large?: boolean;
  props: Pick<IProps, "getScreenshot" | "loadScreenshot">;
}> = ({ save, large, props }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const dim = save.attributes.screenshot as { width: number; height: number } | undefined;
  const corrupted = save.attributes.corrupted === true;
  const buffer = dim !== undefined ? props.getScreenshot(save.id) : undefined;

  useEffect(() => {
    if (corrupted || (dim !== undefined && buffer !== undefined) || loading.has(save.id)) return;
    loading.add(save.id);
    props
      .loadScreenshot(save)
      .catch(() => undefined)
      .finally(() => loading.delete(save.id));
  }, [save.id, dim, buffer, corrupted]);

  useEffect(() => {
    const canvas = ref.current;
    if (canvas === null || dim === undefined || buffer === undefined) return;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    const image = ctx.createImageData(Math.max(dim.width, 1), Math.max(dim.height, 1));
    image.data.set(buffer);
    ctx.putImageData(image, 0, 0);
  }, [dim, buffer]);

  const className = large === true ? "mx-shot mx-shot-lg" : "mx-shot";
  if (dim === undefined || buffer === undefined) {
    return (
      <span className={className + " mx-shot-empty"}>
        <I name={corrupted ? "warn" : "pad"} />
      </span>
    );
  }
  return <canvas ref={ref} className={className} height={dim.height} width={dim.width} />;
};

export const SavegamesPage: FC<IProps> = (props) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const pageActive = usePageActive();
  const sizeScale = useSizeScale();
  const saves = useSelector((state: IState) => (state.session as any).saves?.saves ?? {}) as Record<
    string,
    ISave
  >;
  const truncated = useSelector(
    (state: IState) => (state.session as any).saves?.savesTruncated === true,
  );
  const folder = useSelector((state: IState) => (state.session as any).saves?.savegamePath ?? "");
  const profiles = useSelector((state: IState) => state.persistent.profiles);
  const current = useSelector(activeProfile);

  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [importFrom, setImportFrom] = useState<string | undefined>(undefined);
  const [imported, setImported] = useState<Record<string, ISave> | undefined>(undefined);
  const [menu, setMenu] = useState<{ x: number; y: number; alignRight?: boolean } | undefined>(
    undefined,
  );
  const [rowMenu, setRowMenu] = useState<{ x: number; y: number; save: ISave } | undefined>(
    undefined,
  );
  const [installed, setInstalled] = useState<Set<string> | undefined>(undefined);

  // le profil d'où l'on importe : seulement ceux qui ont leurs propres sauvegardes, pour ce jeu
  const sources = useMemo(
    () =>
      Object.values(profiles ?? {}).filter(
        (p) =>
          p.gameId === current?.gameId &&
          p.id !== current?.id &&
          (p as any).features?.local_saves === true,
      ),
    [profiles, current],
  );

  const shown = importFrom !== undefined ? (imported ?? {}) : saves;
  const list = useMemo(() => Object.values(shown).sort((a, b) => created(b) - created(a)), [shown]);
  const selected = list.find((s) => s.id === selectedId) ?? list[0];

  // quels plugins de la sauvegarde manquent dans la liste de l'utilisateur
  useEffect(() => {
    if (!pageActive) return undefined;
    let cancelled = false;
    props
      .getInstalledPlugins()
      .then((names) => {
        if (!cancelled) setInstalled(new Set(names.map((n) => n.toLowerCase())));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pageActive, saves]);

  const missing = useMemo(() => {
    const plugins = (selected?.attributes.plugins ?? []) as string[];
    if (installed === undefined) return [];
    return plugins.filter((name) => !installed.has(name.toLowerCase()));
  }, [selected, installed]);

  const startImport = (profileId: string) => {
    setImportFrom(profileId);
    setImported(undefined);
    setSelectedId(undefined);
    props
      .onLoadSaves(profileId)
      .then((loaded) => {
        const dict: Record<string, ISave> = {};
        loaded.forEach((save) => (dict[save.id] = save));
        setImported(dict);
      })
      .catch((err) => {
        setImported({});
        api.showErrorNotification(t("Failed to load savegames"), err, { allowReport: false });
      });
  };
  const stopImport = () => {
    setImportFrom(undefined);
    setImported(undefined);
    setSelectedId(undefined);
  };

  const askImport = async (items: ISave[]) => {
    if (importFrom === undefined || items.length === 0) return;
    const fileNames = items.map((s) => s.attributes.filename as string);
    const result = await api.showDialog(
      "question",
      t("Import savegames"),
      {
        text:
          items.length === 1
            ? t("This savegame is added to the current profile.")
            : t("These {{count}} savegames are added to the current profile.", {
                count: items.length,
              }),
        message: fileNames.join("\n"),
      },
      [{ label: t("Cancel") }, { label: t("Move") }, { label: t("Copy"), default: true }],
    );
    if (result.action === t("Cancel")) return;
    try {
      const { errors, allowReport } = await props.onTransferSavegames(
        importFrom,
        fileNames,
        result.action === t("Copy"),
      );
      if (errors === undefined || errors.length === 0) {
        api.sendNotification({
          type: "success",
          message: t("{{count}} savegames imported", { count: items.length }),
          displayMS: 2000,
        });
      } else {
        api.showErrorNotification(t("Not all savegames could be imported"), errors.join("\n"), {
          allowReport,
        });
      }
      startImport(importFrom);
    } catch (err) {
      api.showErrorNotification(t("Failed to import savegames"), err as Error);
    }
  };

  const askDelete = async (save: ISave) => {
    const result = await api.showDialog(
      "question",
      t("Delete this savegame?"),
      {
        text: t("The savegame file is deleted from the disk."),
        message: save.attributes.filename as string,
      },
      [{ label: t("Cancel"), default: true }, { label: t("Delete") }],
    );
    if (result.action !== t("Delete")) return;
    await props.onRemoveSavegames(undefined, [save.id]);
  };

  const sub =
    importFrom !== undefined
      ? t("Importing from the profile {{name}}", { name: profiles?.[importFrom]?.name ?? "" })
      : [
          t("{{count}} savegames", { count: list.length, n: count(list.length) }),
          truncated ? t("the most recent ones only") : undefined,
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <div className="mx-page mx-own">
      <PageHeader sub={sub} title={t("Save games")}>
        <Button icon="refresh" onClick={props.onRefresh}>
          {t("Refresh")}
        </Button>
        {sources.length > 0 && (
          <Button
            icon="down"
            onClick={(evt) => {
              const rect = evt.currentTarget.getBoundingClientRect();
              setMenu({ x: rect.right, y: rect.bottom + 4, alignRight: true });
            }}
          >
            {t("Import from a profile…")}
          </Button>
        )}
        {folder !== "" && (
          <Button icon="ext" onClick={() => void shell.openPath(folder)}>
            {t("Open the folder")}
          </Button>
        )}
      </PageHeader>

      {importFrom !== undefined && (
        <div className="mx-note mx-ok mx-importbar">
          <I name="down" />
          <div>{t("Pick a savegame to add it to the current profile, or import them all.")}</div>
          <Button disabled={list.length === 0} primary onClick={() => void askImport(list)}>
            {t("Import all…")}
          </Button>
          <Button onClick={stopImport}>{t("Cancel")}</Button>
        </div>
      )}

      <div className="mx-tbl">
        <div className="mx-th mx-csv">
          <span />
          <span>{t("Character")}</span>
          <span>{t("Created")}</span>
          <span>{t("Play time")}</span>
          <span>{t("Size")}</span>
          <span />
        </div>
        {list.length === 0 ? (
          <div className="mx-tr mx-tall">
            <span className="mx-muted">
              {importFrom !== undefined && imported === undefined
                ? t("Loading…")
                : t("No savegame found.")}
            </span>
          </div>
        ) : (
          <VirtualRows
            items={list}
            rowHeight={56 * sizeScale}
            scrollToIndex={selected !== undefined ? list.indexOf(selected) : undefined}
            renderRow={(save, index) => (
              <div
                key={save.id}
                className={[
                  "mx-tr mx-tall mx-csv",
                  index % 2 === 1 ? "mx-odd" : "",
                  save.id === selected?.id ? "mx-on" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedId(save.id)}
              >
                <Shot props={props} save={save} />
                <div className="mx-t2">
                  <span className="mx-nm">{heading(save, t)}</span>
                  <small className="mx-nm">{subline(save, t)}</small>
                </div>
                <span className="mx-muted mx-nm">
                  {created(save) > 0 ? dayTime(created(save), t) : "–"}
                </span>
                <span className="mx-muted mx-nm mx-tnum">{playTime(save)}</span>
                <span className="mx-muted mx-nm mx-tnum">{size(save.fileSize)}</span>
                <button
                  aria-label={t("More actions")}
                  className="mx-ibtn mx-rowib"
                  title={t("More actions")}
                  type="button"
                  onClick={(evt) => {
                    evt.stopPropagation();
                    const box = evt.currentTarget.getBoundingClientRect();
                    setRowMenu({ x: box.right, y: box.bottom + 4, save });
                  }}
                >
                  <I name="more" />
                </button>
              </div>
            )}
          />
        )}
      </div>

      {selected !== undefined && (
        <Inspector>
          <Shot large props={props} save={selected} />
          <div className="mx-ih">
            <div style={{ minWidth: 0 }}>
              <h3>{heading(selected, t)}</h3>
              <p>{subline(selected, t) || "–"}</p>
            </div>
          </div>
          {unreadable(selected) && (
            <div className="mx-note mx-warn">
              <I name="warn" />
              <div>{t("This savegame could not be read. Its file may be damaged.")}</div>
            </div>
          )}
          {missing.length > 0 && importFrom === undefined && (
            <div className="mx-note mx-warn">
              <I name="warn" />
              <div>
                {t("{{count}} plugins of this savegame are not in your load order.", {
                  count: missing.length,
                  n: count(missing.length),
                })}
              </div>
            </div>
          )}
          <div className="mx-ist">{t("Details")}</div>
          <div className="mx-kv">
            <div>
              <span>{t("Game location")}</span>
              <b>{String(selected.attributes.location ?? "–")}</b>
            </div>
            <div>
              <span>{t("Created")}</span>
              <b>{created(selected) > 0 ? dayTime(created(selected), t) : "–"}</b>
            </div>
            <div>
              <span>{t("Play time")}</span>
              <b className="mx-tnum">{playTime(selected)}</b>
            </div>
            <div>
              <span>{t("Size")}</span>
              <b className="mx-tnum">{size(selected.fileSize)}</b>
            </div>
            <div>
              <span>{t("Plugins")}</span>
              <b className="mx-tnum">
                {count(((selected.attributes.plugins ?? []) as string[]).length)}
              </b>
            </div>
            <div>
              <span>{t("File")}</span>
              <b className="mx-nm">{String(selected.attributes.filename ?? selected.id)}</b>
            </div>
          </div>
          <div className="mx-acts">
            {importFrom !== undefined ? (
              <Button icon="down" primary onClick={() => void askImport([selected])}>
                {t("Import this savegame…")}
              </Button>
            ) : (
              <>
                <Button
                  disabled={unreadable(selected)}
                  icon="undo"
                  primary
                  onClick={() => void props.onRestorePlugins(selected)}
                >
                  {t("Restore the plugins…")}
                </Button>
                <Button danger onClick={() => void askDelete(selected)}>
                  {t("Delete this savegame…")}
                </Button>
              </>
            )}
          </div>
        </Inspector>
      )}

      {menu !== undefined && (
        <FloatingMenu
          at={menu}
          items={sources.map((p) => ({
            label: p.name,
            onSelect: () => startImport(p.id),
          }))}
          onClose={() => setMenu(undefined)}
        />
      )}
      {rowMenu !== undefined && (
        <FloatingMenu
          at={{ x: rowMenu.x, y: rowMenu.y, alignRight: true }}
          items={
            importFrom !== undefined
              ? [
                  {
                    label: t("Import this savegame…"),
                    onSelect: () => void askImport([rowMenu.save]),
                  },
                ]
              : [
                  {
                    label: t("Restore the plugins…"),
                    onSelect: () => void props.onRestorePlugins(rowMenu.save),
                  },
                  "sep",
                  {
                    label: t("Delete this savegame…"),
                    danger: true,
                    onSelect: () => void askDelete(rowMenu.save),
                  },
                ]
          }
          onClose={() => setRowMenu(undefined)}
        />
      )}
    </div>
  );
};
