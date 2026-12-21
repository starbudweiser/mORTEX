/**
 * La page Plugins, au balisage de la maquette validée (gabarits « plugPage » et « plugInsp ») :
 * ordre de chargement, activation, avis de LOOT, glisser-déposer, détail du plugin choisi et
 * passage au format light quand LOOT le juge possible. Les données viennent de usePlugins.
 */
import React, {
  type DragEvent,
  type FC,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { setAttributeFilter } from "@/actions/tables";
import { useMainContext } from "@/contexts";
import type { IState } from "@/types/IState";

import { canClean, useCleaner } from "../engine/useCleaner";
import { useModProvider } from "../engine/useModProvider";
import { type GhostSetter, type IPluginRow, usePlugins } from "../engine/usePlugins";
import { Inspector } from "../shell/inspector";
import { I } from "../ui/icons";
import {
  Button,
  FloatingMenu,
  type IMenuItem,
  PageHeader,
  Pill,
  SearchField,
  Segmented,
  Switch,
  VirtualRows,
  useSizeScale,
} from "../ui/kit";
import { LootSource } from "./LootSource";
import { type IResolveActions, ResolveSheet } from "./ResolveSheet";

type Filter = "all" | "enabled" | "messages" | "conflicts";

interface IUndo {
  label: string;
  run: () => void | Promise<void>;
}

/** hauteur d'une ligne à 100 % (var --row-h de flatmat.css) */
const ROW_H = 44;
const pad = (n: number) => String(n).padStart(2, "0");

/** Les problèmes que l'assistant sait traiter : la pastille l'ouvre. */
const RESOLVABLE = new Set(["missing", "conf", "error", "clean"]);

const StatusCell: FC<{ row: IPluginRow; onResolve: (row: IPluginRow) => void }> = ({
  row,
  onResolve,
}) => {
  const { t } = useTranslation();
  const pill = <StatusPill row={row} />;
  if (!RESOLVABLE.has(row.status)) return pill;
  return (
    <button
      className="mx-pillbtn"
      title={t("Resolve conflicts")}
      type="button"
      onClick={(evt) => {
        evt.stopPropagation();
        onResolve(row);
      }}
    >
      {pill}
    </button>
  );
};

const StatusPill: FC<{ row: IPluginRow }> = ({ row }) => {
  const { t } = useTranslation();
  switch (row.status) {
    case "missing":
      return (
        <Pill icon="warn" kind="conf">
          {t("Missing master file")}
        </Pill>
      );
    case "conf":
      return (
        <Pill icon="warn" kind="conf">
          {t("Conflict")}
        </Pill>
      );
    case "error":
      return (
        <Pill icon="warn" kind="conf">
          {t("LOOT error")}
        </Pill>
      );
    case "clean":
      return <Pill kind="warn">{t("Cleaning advised")}</Pill>;
    case "warn":
      return <Pill kind="warn">{t("Warning")}</Pill>;
    case "info":
      return <Pill kind="off">{t("Note")}</Pill>;
    default:
      return <span className="mx-muted mx-nm">—</span>;
  }
};

export const PluginsPage: FC<{ onSetPluginGhost?: GhostSetter; rescanPlugins?: () => void }> = (
  props,
) => {
  const { t } = useTranslation();
  const sizeScale = useSizeScale();
  const dispatch = useDispatch();
  const handlers = useMemo(
    () => ({ onSetPluginGhost: props.onSetPluginGhost, rescanPlugins: props.rescanPlugins }),
    [props.onSetPluginGhost, props.rescanPlugins],
  );
  const plugins = usePlugins(handlers);
  const { rows, counts } = plugins;

  // le filtre posé par un lien d'une vérification de santé (« voir le plugin »)
  const linkedName = useSelector(
    (state: IState) =>
      (state.settings.tables?.["gamebryo-plugins"]?.filter as Record<string, string> | undefined)
        ?.name,
  );
  const [query, setQuery] = useState(linkedName ?? "");
  useEffect(() => {
    if (linkedName !== undefined) setQuery(linkedName);
  }, [linkedName]);
  const changeQuery = (value: string) => {
    setQuery(value);
    if (linkedName !== undefined && value !== linkedName) {
      dispatch(setAttributeFilter("gamebryo-plugins", "name", undefined));
    }
  };

  const [filter, setFilter] = useState<Filter>("all");
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter === "enabled" && !row.enabled) return false;
      if (filter === "messages" && row.status === "ok") return false;
      if (
        filter === "conflicts" &&
        row.status !== "missing" &&
        row.status !== "conf" &&
        row.status !== "error"
      ) {
        return false;
      }
      return (
        q === "" ||
        row.name.toLowerCase().includes(q) ||
        (row.modName ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, filter, query]);

  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const selected = rows.find((r) => r.id === selectedId);
  const selectedIndex = visible.findIndex((r) => r.id === selectedId);

  // ---- annulation des actions faites ici (⌘Z) ----
  const undoStack = useRef<IUndo[]>([]);
  const pushUndo = useCallback((undo: IUndo) => {
    undoStack.current.push(undo);
    if (undoStack.current.length > 50) undoStack.current.shift();
  }, []);
  const undo = useCallback(() => {
    const last = undoStack.current.pop();
    if (last !== undefined) void last.run();
  }, []);

  const toggle = useCallback(
    (row: IPluginRow, on: boolean) => {
      if (row.native || row.blueprint) return;
      plugins.setEnabled(row, on);
      pushUndo({ label: row.name, run: () => plugins.setEnabled({ ...row, ghost: false }, !on) });
    },
    [plugins, pushUndo],
  );

  const move = useCallback(
    (row: IPluginRow, delta: number) => {
      const before = plugins.moveBy(row, delta);
      if (before !== undefined)
        pushUndo({ label: row.name, run: () => plugins.applyOrder(before) });
    },
    [plugins, pushUndo],
  );

  const setLight = useCallback(
    (row: IPluginRow, enable: boolean) => {
      void plugins
        .setLight(row, enable)
        .then(() => pushUndo({ label: row.name, run: () => plugins.setLight(row, !enable) }));
    },
    [plugins, pushUndo],
  );

  // ---- nettoyage ----
  const { api } = useMainContext();
  const cleaner = useCleaner();
  const provider = useModProvider();
  const cleanable = canClean(plugins.gameId);
  const [cleaningId, setCleaningId] = useState<string | undefined>(undefined);

  /** Rien à retirer : le dire, et expliquer l'écart quand LOOT conseillait le nettoyage. */
  const nothingToClean = useCallback(
    (row: IPluginRow, report: { keptParents: number; unverifiable: number }) => {
      const parts = [t("Nothing to clean in {{name}}.", { name: row.name })];
      if (row.dirty && (row.dirtyInfo?.itm ?? 0) > 0) {
        parts[0] = t(
          "LOOT counts {{count}} records identical to their masters in {{name}}, but mORTEX finds none it can remove safely. The file was not changed.",
          { count: row.dirtyInfo?.itm ?? 0, name: row.name },
        );
      }
      if (report.keptParents > 0) {
        parts.push(
          t(
            "{{count}} identical records stay because changed records depend on them (characters, objects placed in a cell).",
            { count: report.keptParents },
          ),
        );
      }
      if (report.unverifiable > 0) {
        parts.push(
          t("{{count}} records cannot be checked against their masters and stay untouched.", {
            count: report.unverifiable,
          }),
        );
      }
      api.sendNotification({
        type: "info",
        message: parts.join(" "),
        displayMS: parts.length > 1 || row.dirty ? 10000 : 5000,
      });
    },
    [api, t],
  );

  /** Nettoie sans rien demander (l'assistant a déjà eu l'accord) ; rend de quoi défaire. */
  const runClean = useCallback(
    async (row: IPluginRow): Promise<(() => Promise<void>) | undefined> => {
      setCleaningId(row.id);
      try {
        const outcome = await cleaner.clean(row);
        const undo = outcome.undo;
        if (undo === undefined) {
          nothingToClean(row, outcome.report);
          return undefined;
        }
        api.sendNotification({
          type: "success",
          message: t(
            "{{name}} cleaned: {{itm}} identical records removed, {{udr}} references restored.",
            {
              name: row.name,
              itm: outcome.report.itm,
              udr: outcome.report.udr,
            },
          ),
          displayMS: 6000,
        });
        plugins.refresh();
        return async () => {
          await undo();
          plugins.refresh();
        };
      } catch (err) {
        api.showErrorNotification("Failed to clean the plugin", err as Error, {
          allowReport: false,
        });
        return undefined;
      } finally {
        setCleaningId(undefined);
      }
    },
    [api, cleaner, nothingToClean, plugins, t],
  );

  /** « Nettoyer… » : analyse d'abord, puis dit exactement ce qui sera fait avant de le faire. */
  const askClean = useCallback(
    async (row: IPluginRow) => {
      setCleaningId(row.id);
      let report;
      try {
        report = await cleaner.analyse(row);
      } catch (err) {
        api.showErrorNotification("Failed to clean the plugin", err as Error, {
          allowReport: false,
        });
        return;
      } finally {
        setCleaningId(undefined);
      }
      if (report.itm === 0 && report.udr === 0) {
        nothingToClean(row, report);
        return;
      }
      const lines = [
        t(
          "mORTEX will remove {{itm}} records identical to their masters and restore {{udr}} deleted references, disabled and moved below the ground.",
          {
            itm: report.itm,
            udr: report.udr,
          },
        ),
      ];
      if (report.navmeshDeleted > 0) {
        lines.push(
          t("{{count}} deleted navmeshes stay as they are: they have to be fixed by hand.", {
            count: report.navmeshDeleted,
          }),
        );
      }
      if (report.unverifiable > 0) {
        lines.push(
          t("{{count}} records cannot be checked against their masters and stay untouched.", {
            count: report.unverifiable,
          }),
        );
      }
      lines.push(t("The original file is backed up, and ⌘Z puts it back."));
      const result = await api.showDialog(
        "question",
        t("Clean {{name}}?", { name: row.name }),
        { text: lines.join("\n\n") },
        [{ label: t("Cancel") }, { label: t("Clean it"), default: true }],
      );
      if (result.action !== t("Clean it")) return;
      const undo = await runClean(row);
      if (undo !== undefined) pushUndo({ label: row.name, run: undo });
    },
    [api, cleaner, nothingToClean, runClean, pushUndo, t],
  );

  // ---- assistant « Résoudre les conflits » ----
  const [resolving, setResolving] = useState<IPluginRow[] | undefined>(undefined);
  const openResolve = useCallback(
    (row?: IPluginRow) => {
      setResolving(
        row !== undefined
          ? [row]
          : rows.filter(
              (r) => r.status === "missing" || r.status === "conf" || r.status === "error",
            ),
      );
    },
    [rows],
  );
  const resolveActions = useMemo(
    (): IResolveActions => ({
      setEnabled: plugins.setEnabled,
      clean: cleanable ? runClean : undefined,
      findProvider: provider.findProvider,
      setModEnabled: provider.setEnabled,
      deploy: provider.deploy,
    }),
    [plugins.setEnabled, cleanable, runClean, provider],
  );

  const sort = useCallback(() => {
    plugins
      .sort()
      .then((before) => pushUndo({ label: "LOOT", run: () => plugins.applyOrder(before) }))
      .catch(() => undefined);
  }, [plugins, pushUndo]);

  // clavier : ⌘Z, flèches pour changer de plugin, ⌥↑/⌥↓ pour le déplacer, espace pour (dés)activer
  useEffect(() => {
    const onKey = (evt: KeyboardEvent) => {
      const target = evt.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, [contenteditable=true]")
      ) {
        return;
      }
      if (evt.metaKey && !evt.shiftKey && evt.key.toLowerCase() === "z") {
        if (undoStack.current.length > 0) {
          evt.preventDefault();
          undo();
        }
        return;
      }
      if (evt.key !== "ArrowDown" && evt.key !== "ArrowUp" && evt.key !== " ") return;
      if (visible.length === 0) return;
      evt.preventDefault();
      const current = selectedIndex < 0 ? -1 : selectedIndex;
      const row = visible[current];
      if (evt.key === " ") {
        if (row !== undefined) toggle(row, !row.enabled);
        return;
      }
      const delta = evt.key === "ArrowDown" ? 1 : -1;
      if (evt.altKey && row !== undefined) {
        move(row, delta);
        return;
      }
      const next = visible[Math.max(0, Math.min(visible.length - 1, current + delta))];
      if (next !== undefined) setSelectedId(next.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, selectedIndex, toggle, move, undo]);

  // ---- glisser-déposer ----
  const [dragId, setDragId] = useState<string | undefined>(undefined);
  const [dropAt, setDropAt] = useState<{ id: string; after: boolean } | undefined>(undefined);
  const onDragStart = (evt: DragEvent, row: IPluginRow) => {
    if (row.native) {
      evt.preventDefault();
      return;
    }
    evt.dataTransfer.effectAllowed = "move";
    evt.dataTransfer.setData("text/plain", row.name);
    setDragId(row.id);
  };
  const onDragOver = (evt: DragEvent, row: IPluginRow) => {
    if (dragId === undefined || row.id === dragId) return;
    evt.preventDefault();
    const box = (evt.currentTarget as HTMLElement).getBoundingClientRect();
    const after = row.native ? true : evt.clientY > box.top + box.height / 2;
    if (dropAt?.id !== row.id || dropAt.after !== after) setDropAt({ id: row.id, after });
  };
  const onDrop = (evt: DragEvent, row: IPluginRow) => {
    evt.preventDefault();
    const dragged = rows.find((r) => r.id === dragId);
    if (dragged !== undefined && dropAt !== undefined) {
      const before = plugins.moveTo(dragged, row, row.native ? true : dropAt.after);
      if (before !== undefined) {
        pushUndo({ label: dragged.name, run: () => plugins.applyOrder(before) });
      }
    }
    setDragId(undefined);
    setDropAt(undefined);
  };
  const onDragEnd = () => {
    setDragId(undefined);
    setDropAt(undefined);
  };

  // ---- menu ⋯ et clic droit ----
  const [menu, setMenu] = useState<
    { row: IPluginRow; at: { x: number; y: number; alignRight?: boolean } } | undefined
  >(undefined);
  const closeMenu = useCallback(() => setMenu(undefined), []);
  const menuItems = (row: IPluginRow): Array<IMenuItem | "sep"> => {
    const items: Array<IMenuItem | "sep"> = [];
    if (!row.native && !row.blueprint) {
      items.push({
        label: row.enabled ? t("Disable") : t("Enable"),
        onSelect: () => toggle(row, !row.enabled),
      });
    }
    if (!row.native) {
      items.push(
        { label: t("Place higher"), icon: "up", onSelect: () => move(row, -1) },
        { label: t("Place lower"), onSelect: () => move(row, 1) },
      );
    }
    if (row.light === "can") {
      items.push("sep", { label: t("Make light"), onSelect: () => setLight(row, true) });
    } else if (row.light === "is") {
      items.push("sep", { label: t("Make regular"), onSelect: () => setLight(row, false) });
    }
    const repair: IMenuItem[] = [];
    if (RESOLVABLE.has(row.status)) {
      repair.push({ label: t("Resolve…"), icon: "warn", onSelect: () => openResolve(row) });
    }
    if (cleanable && !row.blueprint) {
      repair.push({ label: t("Clean…"), onSelect: () => void askClean(row) });
    }
    if (repair.length > 0) items.push("sep", ...repair);
    return items;
  };

  const lightReason: Record<IPluginRow["light"], string> = {
    can: t("LOOT confirms this plugin fits in the light format."),
    is: t("This plugin is light: it does not use one of the 254 regular slots."),
    "not-deployed": t("Deploy your mods first: the plugin has to be in the game folder."),
    pending: t("LOOT has not looked at this plugin yet."),
    "too-big": t(
      "Its record IDs fall outside the range a light plugin allows; they would have to be renumbered first.",
    ),
    none: "",
  };

  if (!plugins.supported) {
    return (
      <div className="mx-page mx-own">
        <PageHeader sub={t("This game has no plugins to manage.")} title={t("Plugins")} />
      </div>
    );
  }

  const sub = (
    <>
      {t("{{count}} plugins", { count: counts.total })} ·{" "}
      {t("{{count}} enabled", { count: counts.enabled })} ·{" "}
      {plugins.lootReady ? (
        <>
          <b>{t("{{count}} messages", { count: counts.messages })}</b> {t("from LOOT")}
        </>
      ) : (
        <b>{t("LOOT is reading the plugins…")}</b>
      )}
    </>
  );

  return (
    <div className="mx-page mx-own">
      <PageHeader sub={sub} title={t("Plugins")}>
        <Button
          icon="refresh"
          title={t("Removes the groups and rules you added to plugins")}
          onClick={plugins.resetRules}
        >
          {t("Reset")}
        </Button>
        <Button disabled={plugins.sorting} icon="list" primary onClick={sort}>
          {plugins.sorting ? t("Sorting…") : t("Sort with LOOT")}
        </Button>
      </PageHeader>

      <div className="mx-tb" data-tour="plugin-filters">
        <Segmented<Filter>
          items={[
            { key: "all", label: t("All"), count: counts.total },
            { key: "enabled", label: t("Enabled plugins"), count: counts.enabled },
            { key: "messages", label: t("Messages"), count: counts.messages },
            { key: "conflicts", label: t("Conflicts"), count: counts.conflicts },
          ]}
          value={filter}
          onChange={setFilter}
        />
        <div className="mx-sp" />
        <SearchField placeholder={t("Search a plugin")} value={query} onChange={changeQuery} />
      </div>

      <div className="mx-tbl">
        <div className="mx-th mx-cplug">
          <span />
          <span>{t("No.")}</span>
          <span>{t("Enabled")}</span>
          <span>{t("Plugin")}</span>
          <span>{t("Type")}</span>
          <span>{t("LOOT message")}</span>
          <span />
        </div>
        <VirtualRows
          items={visible}
          renderRow={(row, index) => (
            <div
              key={row.id}
              className={[
                "mx-tr mx-cplug",
                index % 2 === 1 ? "mx-odd" : "",
                row.id === selectedId ? "mx-on" : "",
                row.id === dragId ? "mx-drag" : "",
                dropAt?.id === row.id ? (dropAt.after ? "mx-dropafter" : "mx-dropbefore") : "",
              ]
                .filter(Boolean)
                .join(" ")}
              draggable={!row.native}
              onClick={() => setSelectedId(row.id)}
              onContextMenu={(evt) => {
                evt.preventDefault();
                setSelectedId(row.id);
                setMenu({ row, at: { x: evt.clientX, y: evt.clientY } });
              }}
              onDragEnd={onDragEnd}
              onDragOver={(evt) => onDragOver(evt, row)}
              onDragStart={(evt) => onDragStart(evt, row)}
              onDrop={(evt) => onDrop(evt, row)}
            >
              <span className={`mx-grip${row.native ? " mx-fixedpos" : ""}`}>
                <I name="grip" />
              </span>
              <span className="mx-num">{pad(row.position)}</span>
              <Switch
                disabled={row.native || row.blueprint}
                label={row.name}
                on={row.enabled}
                onChange={(on) => toggle(row, on)}
              />
              <span className="mx-nm" title={row.name}>
                {row.name}
              </span>
              <Pill kind="off">{row.type}</Pill>
              <StatusCell row={row} onResolve={openResolve} />
              <button
                aria-label={t("More")}
                className="mx-ibtn mx-rowib"
                data-tour="plugin-more"
                type="button"
                onClick={(evt) => {
                  evt.stopPropagation();
                  setSelectedId(row.id);
                  const box = evt.currentTarget.getBoundingClientRect();
                  setMenu({ row, at: { x: box.right, y: box.bottom + 4, alignRight: true } });
                }}
              >
                <I name="more" />
              </button>
            </div>
          )}
          rowHeight={ROW_H * sizeScale}
          scrollToIndex={selectedIndex}
        />
      </div>

      {filter === "conflicts" && counts.conflicts > 0 ? (
        <div className="mx-drop">
          <I name="warn" />
          <span>
            {t("{{count}} plugins have a problem the assistant can solve.", {
              count: counts.conflicts,
            })}
          </span>
          <Button primary onClick={() => openResolve()}>
            {t("Resolve…")}
          </Button>
        </div>
      ) : (
        <div className="mx-drop">
          <I name="info" />
          <span>
            {plugins.autoSort
              ? t("Drag a plugin to change its place; LOOT checks the order at every deployment.")
              : t("Drag a plugin to change its place; automatic sorting by LOOT is off.")}
          </span>
        </div>
      )}

      {resolving !== undefined && (
        <ResolveSheet
          actions={resolveActions}
          allRows={rows}
          rows={resolving}
          onClose={() => setResolving(undefined)}
          onDone={(undo, applied) => {
            setResolving(undefined);
            if (applied > 0) pushUndo({ label: t("Resolve conflicts"), run: undo });
          }}
        />
      )}

      {menu !== undefined && menuItems(menu.row).length > 0 && (
        <FloatingMenu at={menu.at} items={menuItems(menu.row)} onClose={closeMenu} />
      )}

      {selected !== undefined && (
        <Inspector>
          <div className="mx-ih">
            <span className="mx-tile mx-lg">{selected.type}</span>
            <div style={{ minWidth: 0 }}>
              <h3>{selected.name}</h3>
              <p>
                {selected.native
                  ? selected.name.toLowerCase().startsWith("cc")
                    ? t("Creation Club")
                    : t("Base game")
                  : (selected.modName ?? t("Data folder"))}
              </p>
            </div>
          </div>

          {selected.status === "missing" ? (
            <div className="mx-note mx-conf">
              <I name="warn" />
              <div>
                {t("Missing or disabled masters: {{names}}.", {
                  names: selected.missingMasters.join(", ") || t("unknown"),
                })}
              </div>
            </div>
          ) : selected.status === "conf" ? (
            <div className="mx-note mx-conf">
              <I name="warn" />
              <div>
                {t("LOOT: this plugin is incompatible with {{names}}.", {
                  names: selected.incompatible.map((i) => i.label).join(", "),
                })}
              </div>
            </div>
          ) : null}
          {selected.messages.map((msg, idx) => (
            <div
              key={idx}
              className={`mx-note ${msg.type === 2 ? "mx-conf" : msg.type === 1 ? "mx-warn" : ""}`}
            >
              <I name={msg.type === 0 ? "info" : "warn"} />
              <div>{msg.text}</div>
            </div>
          ))}
          {selected.dirty && (
            <div className="mx-note mx-warn">
              <I name="info" />
              <div>
                {selected.dirtyInfo !== undefined
                  ? t(
                      "LOOT advises cleaning it: {{itm}} records identical to the master, {{udr}} deleted references.",
                      {
                        itm: selected.dirtyInfo.itm,
                        udr: selected.dirtyInfo.udr,
                      },
                    )
                  : t("LOOT advises cleaning it.")}
              </div>
            </div>
          )}
          {selected.status === "ok" && (
            <div className="mx-note mx-ok">
              <I name="check" />
              <div>
                {plugins.lootReady
                  ? t("No message from LOOT. Masters present.")
                  : t("LOOT is reading the plugins…")}
              </div>
            </div>
          )}

          <div className="mx-ist">{t("Details")}</div>
          <div className="mx-kv">
            <div>
              <span>{t("Position")}</span>
              <b className="mx-tnum">
                {t("{{position}} of {{total}}", {
                  position: pad(selected.position),
                  total: counts.total,
                })}
              </b>
            </div>
            <div>
              <span>{t("Type")}</span>
              <b>{selected.type}</b>
            </div>
            <div>
              <span>{t("Master files")}</span>
              <b>
                {selected.masters.length === 0
                  ? t("none")
                  : selected.masters.length === 1
                    ? selected.masters[0]
                    : `${selected.masters[0]} +${selected.masters.length - 1}`}
              </b>
            </div>
            <div>
              <span>{t("Enabled")}</span>
              <b>{selected.enabled ? t("yes") : t("no")}</b>
            </div>
            {selected.light !== "none" && (
              <div title={lightReason[selected.light]}>
                <span>{t("Light format")}</span>
                <b>
                  {selected.light === "is"
                    ? t("yes")
                    : selected.light === "can"
                      ? t("possible")
                      : t("not possible")}
                </b>
              </div>
            )}
          </div>

          <div className="mx-acts">
            {!selected.native && (
              <Button
                icon="up"
                primary
                disabled={selected.position === 0}
                onClick={() => move(selected, -1)}
              >
                {t("Place higher")}
              </Button>
            )}
            {!selected.native && !selected.blueprint && (
              <Button onClick={() => toggle(selected, !selected.enabled)}>
                {selected.enabled ? t("Disable") : t("Enable")}
              </Button>
            )}
            {selected.light !== "none" && (
              <Button
                disabled={selected.light !== "can" && selected.light !== "is"}
                title={lightReason[selected.light]}
                onClick={() => setLight(selected, selected.light !== "is")}
              >
                {selected.light === "is" ? t("Make regular") : t("Make light")}
              </Button>
            )}
            {RESOLVABLE.has(selected.status) && selected.status !== "clean" && (
              <Button icon="warn" onClick={() => openResolve(selected)}>
                {t("Resolve…")}
              </Button>
            )}
            {cleanable && selected.dirty && (
              <Button disabled={cleaningId !== undefined} onClick={() => void askClean(selected)}>
                {cleaningId === selected.id ? t("Analysing…") : t("Clean…")}
              </Button>
            )}
            {(selected.messages.length > 0 || selected.dirty || selected.status === "conf") && (
              <LootSource />
            )}
            <div className="mx-undo">
              <I name="undo" />
              {t("Everything can be undone:")}
              <kbd>⌘Z</kbd>
            </div>
          </div>
        </Inspector>
      )}
    </div>
  );
};
