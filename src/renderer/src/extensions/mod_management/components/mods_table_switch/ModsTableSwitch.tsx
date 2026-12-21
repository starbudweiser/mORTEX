import React, {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import ErrorBoundary from "@/controls/ErrorBoundary";
import type { ITableRowAction } from "@/controls/Table";
import { ExtensionContext } from "@/ExtensionProvider";
import { activeGameId } from "@/extensions/profile_management/selectors";
import { SELECT_MOD_EVENT, takeModSelection } from "@/mortex/engine/modSelection";
import type { IState } from "@/types/IState";
import { Button } from "@/ui/components/button/Button";
import { useDisplayOptionsAction } from "@/ui/components/display_options/useDisplayOptionsAction.hook";
import { DropdownBlock } from "@/ui/components/dropdown/DropdownBlock";
import { DropdownDivider } from "@/ui/components/dropdown/DropdownDivider";
import { Switch } from "@/ui/components/form/switch/Switch";
import { Image } from "@/ui/components/image/Image";
import { NoResults } from "@/ui/components/no_results/NoResults";
import { Table } from "@/ui/components/table/Table";
import { TableSelectionBar } from "@/ui/components/table/table_selection_bar/TableSelectionBar";
import { Toolbar } from "@/ui/components/toolbar/Toolbar";
import type { IToolbarAnalytics } from "@/ui/components/toolbar/Toolbar.context";
import { ToolbarGroup } from "@/ui/components/toolbar/ToolbarGroup";
import type { IToolbarAction } from "@/ui/components/toolbar/ToolbarGroup";
import { ToolbarMenu } from "@/ui/components/toolbar/ToolbarMenu";
import { useToolbarAnalytics } from "@/ui/components/toolbar/useToolbarAnalytics.hook";
import { LegacyTitleTooltips } from "@/ui/components/tooltip/legacy_title_tooltips/LegacyTitleTooltips";
import { Tooltip } from "@/ui/components/tooltip/Tooltip";
import { Typography } from "@/ui/components/typography/Typography";
import { joinClasses } from "@/ui/utils/joinClasses";

import { setModsTablePropertiesOpen } from "../../actions/settings";
import { useCollectionGroupActions } from "../../hooks/use_collection_group_actions/useCollectionGroupActions.hook";
import { useGroupEnabled } from "../../hooks/use_group_enabled/useGroupEnabled.hook";
import { useInstallMods } from "../../hooks/use_install_mods/useInstallMods.hook";
import {
  MOD_ROW_PINNING_ID,
  MOD_SELECTION_PINNING_ID,
  useModRowActions,
  useModSelectionActions,
} from "../../hooks/use_mod_actions/useModActions.hook";
import { useModsEnabled } from "../../hooks/use_mods_enabled/useModsEnabled.hook";
import {
  MODS_TABLE_TOOLBARS,
  modsTableGroupToolbar,
  type PropertiesOpenedVia,
  useModsTableAnalytics,
} from "../../hooks/use_mods_table_analytics/useModsTableAnalytics.hook";
import {
  type IModsTableColumn,
  useModsTableColumns,
} from "../../hooks/use_mods_table_columns/useModsTableColumns.hook";
import { useModsTableDataColumns } from "../../hooks/use_mods_table_data_columns/useModsTableDataColumns.hook";
import { useModsTableFocusRequest } from "../../hooks/use_mods_table_focus_request/useModsTableFocusRequest.hook";
import {
  useCollectionMemberships,
  useModsTableGroups,
} from "../../hooks/use_mods_table_groups/useModsTableGroups.hook";
import { useModsTableNameFilter } from "../../hooks/use_mods_table_name_filter/useModsTableNameFilter.hook";
import { useModsTableSearch } from "../../hooks/use_mods_table_search/useModsTableSearch.hook";
import { useModsTableView } from "../../hooks/use_mods_table_view/useModsTableView.hook";
import {
  RegisteredModsInputsProvider,
  useRegisteredModsColumns,
} from "../../hooks/use_registered_mods_columns/useRegisteredModsColumns.hook";
import type { IModWithState } from "../../types/IModProps";
import { modHasUpdate } from "../../util/mod_has_update/modHasUpdate";
import { filterModsByStatus } from "../../util/mods_table_filters/modsTableFilters";
import {
  allModRows,
  type IModGroup,
  type IModRow,
} from "../../util/mods_table_views/modsTableViews";
import { CollectionHoverCard } from "../collection_hover_card/CollectionHoverCard";
import { CollectionRevision } from "../collection_revision/CollectionRevision";
import { DisableSharedModsModal } from "../disable_shared_mods_modal/DisableSharedModsModal";
import { ModHoverCard } from "../mod_hover_card/ModHoverCard";
import { ModInspector } from "../mod_inspector/ModInspector";
import { ModPropertiesPanel } from "../mod_properties_panel/ModPropertiesPanel";
import {
  actionsWidth,
  ModRowActions,
  ModRowToggle,
  PINNED_ACTION_WIDTH,
} from "../mod_row_actions/ModRowActions";
import { ModStatusPill, modStatusKind } from "../mod_status_pill/ModStatusPill";
import {
  MOD_VERSION_GROUPS,
  ModVersion,
  modVersionGroup,
  modVersionGroupName,
  modVersionText,
} from "../mod_version/ModVersion";
import { ModsTableColumnToggles } from "../mods_table_column_toggles/ModsTableColumnToggles";
import { ModsTableGroupBy } from "../mods_table_group_by/ModsTableGroupBy";
import { ModsTableToolbar, type ModsQuickFilter } from "../mods_table_toolbar/ModsTableToolbar";

interface IModsTableSwitchProps {
  /** The mods, collections among them: the collections head their groups, never rows. */
  mods: { [id: string]: IModWithState };
  /** The table shown unless the user has switched to the beta view. */
  legacy: ReactNode;
  /** Enables or disables mods, installing any that are only downloaded first; settles once done. */
  onSetModsEnabled: (modIds: string[], enabled: boolean) => void | PromiseLike<unknown>;
  /** The legacy table's row actions, offered in each row's menu with the extensions' own. */
  rowActions?: ITableRowAction[];
  /** Each listed mod's installed versions and variants, itself included, by its id. */
  alternatives?: { [modId: string]: IModWithState[] };
  /** Switches from a mod to another of its versions or variants, by id. */
  onSelectVersion?: (modId: string, alternativeId: string) => void;
  /** Removes one of a mod's versions or variants, by id, asking first. */
  onRemoveVersion?: (alternativeId: string) => void;
}

const betaTable = (state: IState) => state.settings.mods?.betaTable === true;

const propertiesOpen = (state: IState) => state.settings.mods?.propertiesOpen === true;

/** The Properties panel's width, its rule down its left included; the toolbar reaches over it. */
const PROPERTIES_WIDTH = "26.5rem" as const;

/** mORTEX, Flat Mat : la fiche du mod sélectionné, une carte de 17 rem avec sa marge de 0,75 rem. */
const INSPECTOR_WIDTH = "18.5rem" as const;

/**
 * A menu's actions with Properties after its "open" section's, where it reads as one more thing
 * to open; at the end if there's none.
 */
const withProperties = (actions: IToolbarAction[], properties: IToolbarAction) => {
  const lastOpen = actions.findLastIndex(({ section }) => section === "open");
  const at = lastOpen === -1 ? actions.length : lastOpen + 1;
  return [...actions.slice(0, at), properties, ...actions.slice(at)];
};

/**
 * The mods, kept as the same array while each is the same object as before, so what's drawn for
 * them, such as an extension's field in the panel, isn't drawn again when another mod changes.
 */
const useStableMods = (mods: IModWithState[]) => {
  const previous = useRef(mods);
  const kept = previous.current;
  const same = kept.length === mods.length && kept.every((mod, index) => mod === mods[index]);
  if (!same) {
    previous.current = mods;
  }
  return previous.current;
};

/** The groups the Status column puts rows in, in order; ids, not names. */
const STATUS_GROUPS = [
  "never-installed",
  "uninstalled",
  "installing",
  "enabled",
  "disabled",
] as const;

type StatusGroup = (typeof STATUS_GROUPS)[number];

/** Each group's name, by its key; one per group, so a group added without one won't build. */
const STATUS_GROUP_NAMES: Record<StatusGroup, string> = {
  "never-installed": "modsTable::groups::neverInstalled",
  uninstalled: "modsTable::groups::uninstalled",
  installing: "modsTable::groups::installing",
  enabled: "modsTable::groups::enabled",
  disabled: "modsTable::groups::disabled",
};

const isStatusGroup = (value: string): value is StatusGroup =>
  (STATUS_GROUPS as readonly string[]).includes(value);

const NO_ROW_ACTIONS: ITableRowAction[] = [];
const NO_ALTERNATIVES: { [modId: string]: IModWithState[] } = {};
const NO_MODS: { [id: string]: IModWithState } = {};
const nop = () => undefined;

const EMPTY_FILTER_TEXT: Record<Exclude<ModsQuickFilter, "all">, string> = {
  enabled: "No enabled mods",
  conflicts: "No unresolved file conflicts",
  updates: "All mods are up to date",
  archives: "No archive waiting to be installed",
};

/**
 * The Mods page's table: the classic one, or the new one while the user has the beta view on.
 *
 * The new table is asked to show a group or a mod; see useModsTableFocusRequest. A selected mod
 * the filters hide is deselected while rendering, however it comes to be hidden, so nothing acts on
 * a mod out of sight. With no rows to show, it says the search found nothing only when the filters
 * left some for it, and otherwise that nothing matches the filters.
 *
 * The Properties panel is the new table's aside, pinned over its right edge; the columns scroll
 * sideways clear of it when both don't fit. One title tooltip serves extension controls in both.
 */
export const ModsTableSwitch = ({
  mods,
  legacy,
  onSetModsEnabled,
  rowActions = NO_ROW_ACTIONS,
  alternatives = NO_ALTERNATIVES,
  onSelectVersion = nop,
  onRemoveVersion,
}: IModsTableSwitchProps) => {
  const { t } = useTranslation("mod_management");
  const newTable = useSelector(betaTable);
  const showProperties = useSelector(propertiesOpen);
  // Whether the panel's content is drawn: while it's open, and as it slides shut.
  const [panelMounted, setPanelMounted] = useState(showProperties);
  useEffect(() => {
    if (showProperties) {
      setPanelMounted(true);
    }
  }, [showProperties]);
  const dispatch = useDispatch();

  // The legacy table builds its own rows and groups, so build none for it.
  const tableMods = newTable ? mods : NO_MODS;
  const memberships = useCollectionMemberships(mods);
  const { changing, setEnabled, isEnabled } = useModsEnabled(onSetModsEnabled);
  const [quickFilter, setQuickFilter] = useState<ModsQuickFilter>("all");
  // mORTEX : « Conflits » ne montre que les conflits sans règle ni résolution. Tous les mods qui
  // partagent des fichiers en ont un, et l'onglet redonnait alors la liste « Activé ».
  const unsolvedConflictMods = useSelector(
    (state: IState) =>
      (state.session as { dependencies?: { unsolvedConflictMods?: string[] } }).dependencies
        ?.unsolvedConflictMods,
  );
  const conflicted = useMemo(() => new Set(unsolvedConflictMods ?? []), [unsolvedConflictMods]);

  const enableInstalled = useCallback((ids: string[]) => setEnabled(ids, true), [setEnabled]);
  const installMods = useInstallMods(enableInstalled);
  const install = useCallback((modId: string) => void installMods([modId]), [installMods]);

  const {
    setGroupEnabled,
    pending: pendingDisable,
    disablePending,
    cancelPending,
  } = useGroupEnabled(memberships, setEnabled);

  const dataColumns = useModsTableDataColumns(memberships);

  const { actionsFor, pinnedCount } = useModRowActions(rowActions);

  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set());
  // Those still listed, as a removed mod can't be acted on.
  const selectedIds = useMemo(
    () => [...selected].filter((id) => mods[id] !== undefined),
    [mods, selected],
  );

  // mORTEX : la fiche du mod double-cliqué, à droite de la liste, comme dans l'ancienne interface.
  // Dans Flat Mat elle suit la sélection d'un seul mod, tant que le panneau Propriétés est fermé.
  const matSkin = useSelector((state: IState) => state.settings.window?.matSkin === true);
  const [inspectedId, setInspectedId] = useState<string>();
  const followedId =
    matSkin && !showProperties && selectedIds.length === 1 ? selectedIds[0] : undefined;
  // la fiche prend la place du panneau Propriétés, sous la barre d'outils qui garde toute sa largeur
  const inspectorOpen = followedId !== undefined;
  const shownId = followedId ?? inspectedId;
  const inspectedMod = shownId === undefined ? undefined : mods[shownId];
  const closeInspector = useCallback(() => {
    setInspectedId(undefined);
    if (matSkin) {
      setSelected(new Set());
    }
  }, [matSkin]);
  // mORTEX : un autre écran (Plugins SKSE…) demande d'afficher un mod précis
  useEffect(() => {
    const select = (id: string | undefined) => {
      if (id !== undefined && mods[id] !== undefined) setSelected(new Set([id]));
    };
    select(takeModSelection());
    const onSelect = () => select(takeModSelection());
    window.addEventListener(SELECT_MOD_EVENT, onSelect);
    return () => window.removeEventListener(SELECT_MOD_EVENT, onSelect);
  }, [mods]);
  const inspectedAction = (title: string) => {
    const action = inspectedMod && actionsFor(inspectedMod.id).find(({ id }) => id === title);
    return action?.onClick !== undefined && !action.disabled ? action.onClick : undefined;
  };
  // Une archive importée (sans données de téléchargement Nexus) garde ses identifiants dans
  // ses attributs : la fiche ouvre alors la page elle-même, par l'événement de Vortex.
  const extensions = React.useContext(ExtensionContext);
  const gameMode = useSelector(activeGameId);
  const openNexus = (() => {
    const viaAction = inspectedAction("Open on Nexus Mods");
    const attributes = inspectedMod?.attributes;
    if (
      viaAction !== undefined ||
      attributes?.source !== "nexus" ||
      attributes.modId === undefined
    ) {
      return viaAction;
    }
    return () =>
      extensions
        ?.getApi()
        .events.emit(
          "open-mod-page",
          attributes.downloadGame ?? gameMode,
          attributes.modId,
          "nexus",
        );
  })();
  const analytics = useModsTableAnalytics();
  const rowTracking = useToolbarAnalytics(MODS_TABLE_TOOLBARS.row);
  const selectionTracking = useToolbarAnalytics(MODS_TABLE_TOOLBARS.selection);

  const collectionActions = useCollectionGroupActions(actionsFor);

  const selectionActions = useModSelectionActions(rowActions, selectedIds);

  // Where the table's header row starts, under its toolbar: the panel starts level with it.
  const [headerOffset, setHeaderOffset] = useState(0);

  const selectedMods = useStableMods(
    useMemo(() => selectedIds.map((id) => mods[id]), [mods, selectedIds]),
  );
  const setPropertiesOpen = useCallback(
    (open: boolean) => dispatch(setModsTablePropertiesOpen(open)),
    [dispatch],
  );
  // Every way of opening the panel counts as one event, sent only when it wasn't open already.
  const openProperties = useCallback(
    (via: PropertiesOpenedVia) => {
      if (!showProperties) {
        analytics.onPropertiesOpened(via);
      }
      setPropertiesOpen(true);
    },
    [analytics, setPropertiesOpen, showProperties],
  );
  const toggleProperties = useCallback(
    () => (showProperties ? setPropertiesOpen(false) : openProperties("toolbar")),
    [openProperties, setPropertiesOpen, showProperties],
  );
  // In the "open" section, as one more way to look at what's selected; not pinnable, as it's no
  // row action, so it has no id to pin it by. Without an id the menu doesn't count it, so it's
  // counted with the panel's other opens instead.
  const propertiesActionFor = useCallback(
    (via: PropertiesOpenedVia): IToolbarAction => ({
      label: t("modsTable::properties::open"),
      icon: { name: "dock_to_left", filled: false },
      section: "open",
      onClick: () => openProperties(via),
    }),
    [openProperties, t],
  );
  const rowPropertiesAction = useMemo(() => propertiesActionFor("row_menu"), [propertiesActionFor]);
  const selectionPropertiesAction = useMemo(
    () => propertiesActionFor("selection_menu"),
    [propertiesActionFor],
  );
  const selectedEnabled = selectedIds.filter((id) => isEnabled(mods[id])).length;

  // A row's actions are for its own mod, which would read as for every selected one.
  const multiSelected = selectedIds.length > 1;
  const shownPins = multiSelected ? 0 : pinnedCount;

  // Apart from the columns, which a toggle rebuilds, as only the language changes these.
  const groupNames = useMemo(
    () => ({
      status: (value: string) => (isStatusGroup(value) ? t(STATUS_GROUP_NAMES[value]) : value),
      version: (value: string) => modVersionGroupName(value, t),
    }),
    [t],
  );

  const columns = useMemo<IModsTableColumn[]>(
    () => [
      // mORTEX : l'interrupteur en première colonne, comme sur les maquettes
      {
        id: "mortex-enabled",
        header: t("Enabled"),
        width: "72px",
        cell: ({ mod, name }) => (
          <ModRowToggle
            enabled={isEnabled(mod)}
            installLabel={t("modsTable::rowActions::installMod", { name })}
            isLoading={changing.has(mod.id)}
            label={t("modsTable::rowActions::enabled", { name })}
            modId={mod.id}
            modState={mod.state}
            onInstall={mod.state === "downloaded" ? install : undefined}
            onSetEnabled={setEnabled}
          />
        ),
        // Part on while only some of its mods are, as after keeping the shared ones.
        groupCell: (group) => {
          const enabled = group.rows.filter(({ mod }) => isEnabled(mod)).length;

          return (
            <Switch
              aria-label={t("modsTable::rowActions::enabled", { name: group.label })}
              checked={group.rows.length > 0 && enabled === group.rows.length}
              indeterminate={enabled > 0 && enabled < group.rows.length}
              isLoading={group.rows.some(({ mod }) => changing.has(mod.id))}
              onChange={(checked) => setGroupEnabled(group, checked)}
            />
          );
        },
      },
      {
        id: "name",
        header: t("modsTable::columns::name"),
        // mORTEX : les colonnes de données se partagent l'espace à parts égales (280 px, 1fr
        // chacune) ; le nom en prend trois parts pour ne plus être coupé (« Better Dungeo… »).
        width: "minmax(320px, 3fr)",
        sort: (a, b) => a.name.localeCompare(b.name),
        searchText: ({ name }) => name,
        cell: ({ mod, name }) => (
          <>
            <ModHoverCard className="ml-2 h-5 rounded-sm" mod={mod} name={name} />

            <span className="ml-2 truncate" title={name}>
              {name}
            </span>
          </>
        ),
        groupCell: ({ avatar, collection, label, rows }) => (
          <>
            {!!avatar && (
              <Image
                alt=""
                className="ml-3.5 h-6 rounded-full"
                fallbackIcon={{ name: "person", filled: true }}
                fit="cover"
                imageType="avatar"
                src={avatar.src}
              />
            )}

            {!!collection && (
              <CollectionHoverCard className="ml-3 h-8 rounded-xs" collection={collection} />
            )}

            <span className="ml-2 truncate">{label}</span>

            <span className="ml-2 font-normal text-translucent-moderate">{rows.length}</span>
          </>
        ),
      },
      {
        id: "status",
        header: t("modsTable::columns::actions"),
        groupLabel: t("modsTable::columns::status"),
        width: actionsWidth(0),
        resizable: false,
        revealWidth: shownPins ? `${PINNED_ACTION_WIDTH * shownPins}px` : undefined,
        sticky: "end",
        groupBy: ({ mod }) => {
          if (mod.state === "downloaded") {
            return mod.attributes?.wasInstalled ? "uninstalled" : "never-installed";
          }
          if (mod.state === "installing") {
            return "installing";
          }
          return isEnabled(mod) ? "enabled" : "disabled";
        },
        groupOrder: STATUS_GROUPS,
        groupValueLabel: groupNames.status,
        cell: ({ mod, name }) => (
          <ModRowActions
            actions={actionsFor(mod.id)}
            enabled={isEnabled(mod)}
            installLabel={t("modsTable::rowActions::installMod", { name })}
            isLoading={changing.has(mod.id)}
            label={t("modsTable::rowActions::enabled", { name })}
            modId={mod.id}
            modState={mod.state}
            switchOnly={multiSelected}
            width={actionsWidth(shownPins)}
            onInstall={mod.state === "downloaded" ? install : undefined}
            showToggle={false}
            onSetEnabled={setEnabled}
          />
        ),
      },
      // The legacy table's, sharing its choice to show it and its place.
      {
        id: "version",
        header: t("modsTable::columns::version"),
        // mORTEX : assez large pour « 1.2 (Nom d'une collection) » sans le tronquer
        width: "320px",
        isToggleable: true,
        position: 40,
        searchText: ({ mod }) => modVersionText(mod, alternatives[mod.id], t),
        groupBy: ({ mod }) => modVersionGroup(mod),
        groupOrder: MOD_VERSION_GROUPS,
        groupValueLabel: groupNames.version,
        cell: ({ mod }) => (
          <ModVersion
            alternatives={alternatives[mod.id]}
            mod={mod}
            onRemove={onRemoveVersion}
            onSelect={onSelectVersion}
          />
        ),
        // A collection's group shows its revision, as the collection's own row does.
        groupCell: ({ collection }) =>
          collection === undefined ? null : <CollectionRevision collection={collection} />,
      },
      // mORTEX : l'état du mod en pastille (à jour, mise à jour, non installé)
      {
        id: "mortex-status",
        header: t("Mod status"),
        width: "140px",
        isToggleable: true,
        position: 45,
        searchText: ({ mod }) => modStatusKind(mod),
        cell: ({ mod }) => <ModStatusPill mod={mod} />,
      },
      ...dataColumns,
    ],
    [
      actionsFor,
      alternatives,
      changing,
      dataColumns,
      groupNames,
      install,
      isEnabled,
      multiSelected,
      onRemoveVersion,
      onSelectVersion,
      setEnabled,
      setGroupEnabled,
      shownPins,
      t,
    ],
  );

  // By the ids alone, as the columns change with the mods, so the registered ones needn't.
  const ownIdList = columns.map(({ id }) => id).join("\n");
  const ownIds = useMemo(() => new Set(ownIdList.split("\n")), [ownIdList]);
  const registered = useRegisteredModsColumns(ownIds, tableMods, newTable);
  const registeredDetails = useMemo(
    () => ({
      attributes: registered.details,
      detailsOnly: registered.detailsOnly,
      values: registered.textChanges,
    }),
    [registered.details, registered.detailsOnly, registered.textChanges],
  );
  const allColumns = useMemo(
    () => [...columns, ...registered.columns],
    [columns, registered.columns],
  );
  const columnIds = useMemo(
    () => new Set([...ownIds, ...registered.columns.map(({ id }) => id)]),
    [ownIds, registered.columns],
  );

  const {
    views,
    view,
    grouping,
    groupingLocked,
    isColumnShown,
    columnWidths,
    sort,
    filters,
    changedFilters,
    isEdited,
    canReset,
    select: selectView,
    setGrouping,
    setSort,
    setFilters,
    resetFilters,
    suspendFilters,
    setColumnVisible,
    setColumnWidths,
    reset: resetView,
    addView,
    renameView,
    removeView,
  } = useModsTableView({
    mods,
    defaultShown: registered.defaultShown,
    columnIds,
  });

  const groupTracking = useToolbarAnalytics(modsTableGroupToolbar(grouping));

  const { visibleColumns, toggles, groupable } = useModsTableColumns(allColumns, isColumnShown);

  // mORTEX : les filtres segmentés de la barre d'outils. « Tous » ne montre que les mods installés :
  // les archives jamais installées noyaient la liste (des milliers de lignes « Non installé ») et
  // ont leur propre onglet.
  const shownMods = useMemo(() => {
    const keep = (mod: IModWithState) => {
      if (quickFilter === "all") {
        // la vue État a son groupe « Désinstallés »
        return view.id === "status" || mod.state !== "downloaded";
      }
      if (quickFilter === "archives") {
        return mod.state === "downloaded";
      }
      if (quickFilter === "enabled") {
        return isEnabled(mod);
      }
      if (quickFilter === "conflicts") {
        return conflicted.has(mod.id);
      }
      return modHasUpdate(mod);
    };

    return Object.fromEntries(Object.entries(tableMods).filter(([, mod]) => keep(mod)));
  }, [tableMods, quickFilter, conflicted, isEnabled, view.id]);

  const filteredMods = useMemo(
    () => filterModsByStatus(shownMods, filters.status, isEnabled),
    [filters.status, isEnabled, shownMods],
  );
  const allRows = useMemo(() => allModRows(shownMods), [shownMods]);
  const isFiltering = filters.status.length > 0 || quickFilter !== "all";
  const rows = useMemo(
    () => (isFiltering ? allModRows(filteredMods) : allRows),
    [allRows, filteredMods, isFiltering],
  );

  if ([...selected].some((id) => !!tableMods[id] && !filteredMods[id])) {
    setSelected(new Set([...selected].filter((id) => !tableMods[id] || !!filteredMods[id])));
  }

  const groups = useModsTableGroups(filteredMods, grouping, groupable, memberships, t);

  const { search, setSearch, changeSearch, isSearching, shownRows, shownGroups } =
    useModsTableSearch({
      rows,
      groups,
      visibleColumns,
      selected,
      setSelected,
      onSearchStarted: analytics.onSearchStarted,
      textChanges: registered.textChanges,
    });

  const { focusGroupId, onGroupFocused, focusModId, onModFocused } = useModsTableFocusRequest({
    groups,
    rows: allRows,
    search,
    setSearch,
    isFilteredOut: useCallback((modId: string) => !filteredMods[modId], [filteredMods]),
    clearFilters: suspendFilters,
  });
  useModsTableNameFilter(setSearch, newTable);

  const displayOptions = useDisplayOptionsAction({
    label: t("modsTable::toolbar::viewOptions"),
    canReset,
    children: (
      <>
        <ModsTableGroupBy
          columns={groupable}
          disabled={groupingLocked}
          grouping={grouping}
          onChange={setGrouping}
        />

        <ModsTableColumnToggles toggles={toggles} onToggle={setColumnVisible} />
      </>
    ),
    onReset: () => resetView("panel"),
  });

  if (!newTable) {
    return <>{legacy}</>;
  }

  /** Une action de la sélection, si elle s'applique à ces mods. */
  const selectionAction = (title: string) => {
    const action = selectionActions.find(({ id }) => id === title);
    return action?.onClick !== undefined && !action.disabled ? action.onClick : undefined;
  };
  const selectedUpdates = selectedIds.filter((id) => !!mods[id] && modHasUpdate(mods[id])).length;
  const checkSelectedUpdates = selectionAction("Check for Update");
  const uninstallSelected = selectionAction("Remove");
  const allSelectedEnabled = selectedEnabled === selectedIds.length;

  // Flat Mat : une capsule flottante avec le compte et les trois gestes courants ; le reste
  // (réinstaller, collections…) reste dans le menu de clic droit des lignes.
  const matFooter = multiSelected && (
    <div
      aria-label={t("{{count}} mods selected", { count: selectedIds.length })}
      className="mat-selbar"
      role="region"
    >
      <b>{t("{{count}} mods selected", { count: selectedIds.length })}</b>
      {selectedUpdates > 0 && (
        <small>{t("{{count}} with an update", { count: selectedUpdates })}</small>
      )}
      <span className="mat-selbar-space" />
      <Button
        appearance="moderate"
        brand="neutral"
        isLoading={selectedIds.some((id) => changing.has(id))}
        size="sm"
        onClick={() => setEnabled(selectedIds, !allSelectedEnabled)}
      >
        {allSelectedEnabled ? t("Disable") : t("Enable")}
      </Button>
      {checkSelectedUpdates !== undefined && (
        <Button
          appearance="strong"
          brand="primary"
          className="mat-selbar-primary"
          leftIcon="refresh"
          size="sm"
          onClick={checkSelectedUpdates}
        >
          {t("Check for updates")}
        </Button>
      )}
      {uninstallSelected !== undefined && (
        <Button
          appearance="weak"
          brand="neutral"
          className="mat-inspector-danger"
          size="sm"
          onClick={uninstallSelected}
        >
          {t("Uninstall…")}
        </Button>
      )}
      <Tooltip content={t("Deselect all")} placement="top">
        <Button
          appearance="moderate"
          aria-label={t("Deselect all")}
          brand="neutral"
          className="mat-selbar-close"
          leftIcon="close"
          size="sm"
          onClick={() => setSelected(new Set())}
        />
      </Tooltip>
    </div>
  );

  const footer = matSkin
    ? matFooter
    : multiSelected && (
        <TableSelectionBar count={selectedIds.length} onClear={() => setSelected(new Set())}>
          <Toolbar
            className="min-w-0 flex-1 justify-end"
            pinningId={MOD_SELECTION_PINNING_ID}
            tracking={selectionTracking}
          >
            {/* Always on the bar, ahead of the menu: the one action that can't be unpinned. */}
            <ToolbarGroup
              actions={selectionActions}
              beforeOverflow={
                <Switch
                  aria-label={t("modsTable::selection::enabled")}
                  checked={selectedEnabled === selectedIds.length}
                  indeterminate={selectedEnabled > 0 && selectedEnabled < selectedIds.length}
                  isLoading={selectedIds.some((id) => changing.has(id))}
                  onChange={(checked) => setEnabled(selectedIds, checked)}
                />
              }
            />
          </Toolbar>
        </TableSelectionBar>
      );

  /** What shows in place of rows: why the filters or the search left none, or nothing. */
  const emptyState = () => {
    if (isSearching && rows.length > 0) {
      return <NoResults icon="search" title={t("modsTable::noResults")} />;
    }

    // mORTEX : un filtre segmenté sans résultat le dit, plutôt qu'une liste vide qui a l'air en panne
    if (quickFilter !== "all" && rows.length === 0) {
      return <NoResults icon="filter_list" title={t(EMPTY_FILTER_TEXT[quickFilter])} />;
    }

    if (isFiltering) {
      return <NoResults icon="filter_list" title={t("modsTable::filters::noResults")} />;
    }

    return isSearching && <NoResults icon="search" title={t("modsTable::noResults")} />;
  };

  const tableProps = {
    // mORTEX : par catégorie, la liste s'ouvre repliée ; une recherche montre ses résultats ouverts
    collapsedByDefault: grouping === "category" && !isSearching,
    focusGroupId,
    onGroupFocused,
    focusRowId: focusModId,
    onRowFocused: onModFocused,
    className: "min-w-0 flex-1 [--nxm-table-end-padding:--spacing(2)]",
    toolbar: (
      <ModsTableToolbar
        changedFilters={changedFilters}
        displayOptions={displayOptions}
        filters={filters}
        isEdited={isEdited}
        search={search}
        selectedView={view.id}
        views={views}
        onAddView={addView}
        onFiltersChange={setFilters}
        onRemoveView={removeView}
        onRenameView={renameView}
        onResetFilters={resetFilters}
        propertiesOpen={showProperties}
        quickFilter={quickFilter}
        onQuickFilterChange={setQuickFilter}
        onSearchChange={changeSearch}
        onSelectView={selectView}
        onToggleProperties={toggleProperties}
      />
    ),
    columns: visibleColumns,
    columnWidths,
    onColumnWidthsChange: setColumnWidths,
    getRowId: ({ mod }: IModRow) => mod.id,
    getRowClassName: (row: IModRow) => registered.rowClassName(row, isColumnShown),
    label: t("modsTable::label"),
    selectable: true,
    getRowLabel: ({ name }: IModRow) => name,
    selectedIds: selected,
    onSelectedIdsChange: setSelected,
    // mORTEX : le double-clic ouvre la fiche du mod (maquettes) ; les propriétés de Vortex restent
    // dans la barre d'outils et le menu de la ligne
    onRowDoubleClick: ({ mod }: IModRow) => setInspectedId(mod.id),
    onHeaderOffsetChange: setHeaderOffset,
    asideWidth: showProperties ? PROPERTIES_WIDTH : inspectorOpen ? INSPECTOR_WIDTH : undefined,
    rowMenu: ({ mod, name }: IModRow, close: () => void) =>
      multiSelected ? (
        <>
          <DropdownBlock>
            <Typography appearance="subdued" typographyType="body-sm">
              {t("modsTable::selection::count", { count: selectedIds.length })}
            </Typography>
          </DropdownBlock>

          <DropdownDivider />

          <ToolbarMenu
            actions={withProperties(selectionActions, selectionPropertiesAction)}
            label={t("modsTable::selection::actions")}
            tracking={selectionTracking}
            onSelect={close}
          />
        </>
      ) : (
        <ToolbarMenu
          actions={withProperties(actionsFor(mod.id), rowPropertiesAction)}
          label={t("modsTable::rowActions::menu", { name })}
          pinningId={MOD_ROW_PINNING_ID}
          pinTarget="row"
          tracking={rowTracking}
          onSelect={close}
        />
      ),
    groupMenu: ({ collection }: IModGroup) => {
      if (!collection) {
        return [];
      }
      return collectionActions(collection);
    },
    groupTracking,
    onMenuOpen: analytics.onMenuOpen,
    sort,
    onSortChange: setSort,
    footer,
    empty: emptyState(),
  };

  // A table takes rows or groups, never both; typed, so neither gains the other as undefined.
  const data: { groups: IModGroup[] } | { rows: IModRow[] } = shownGroups
    ? { groups: shownGroups }
    : { rows: shownRows };

  const inspector =
    inspectedMod === undefined ? undefined : (
      <ModInspector
        key={inspectedMod.id}
        mod={inspectedMod}
        name={allRows.find(({ mod }) => mod.id === inspectedMod.id)?.name ?? inspectedMod.id}
        enabled={isEnabled(inspectedMod)}
        onClose={closeInspector}
        onOpenConflicts={inspectedAction("Manage File Conflicts")}
        onOpenFolder={inspectedAction("Open in File Manager")}
        onOpenNexus={openNexus}
        onToggleEnabled={() => setEnabled([inspectedMod.id], !isEnabled(inspectedMod))}
        onUninstall={inspectedAction("Remove")}
      />
    );

  return (
    <>
      <div
        className="mortex-mods-body relative flex flex-1 items-stretch"
        style={
          {
            "--properties-top": `${headerOffset}px`,
            "--properties-width": inspectorOpen ? INSPECTOR_WIDTH : PROPERTIES_WIDTH,
          } as CSSProperties
        }
      >
        <RegisteredModsInputsProvider value={registered.inputs}>
          <LegacyTitleTooltips>
            <Table
              {...tableProps}
              {...data}
              aside={
                <div
                  className={joinClasses([
                    "absolute top-(--properties-top) right-0 h-[calc(100cqb-var(--properties-top))]",
                    "pointer-events-auto overflow-x-clip bg-surface-low transition-[width]",
                    "before:absolute before:inset-y-0 before:left-0 before:w-px",
                    "before:bg-[linear-gradient(to_bottom,transparent,var(--color-stroke-weak)_3rem)]",
                    showProperties || inspectorOpen ? "w-(--properties-width)" : "w-0",
                  ])}
                  data-testid="mod-properties-slot"
                  onTransitionEnd={(event) => {
                    if (event.target === event.currentTarget && !showProperties) {
                      setPanelMounted(false);
                    }
                  }}
                >
                  {inspectorOpen && inspector}

                  {!inspectorOpen && (showProperties || panelMounted) && (
                    <ErrorBoundary
                      className="w-(--properties-width)"
                      resetKey={selectedIds.join("\n")}
                      visible
                      onHide={() => setPropertiesOpen(false)}
                    >
                      <ModPropertiesPanel
                        className="max-h-[calc(100%-0.5rem)] w-(--properties-width)"
                        memberships={memberships}
                        mods={selectedMods}
                        registered={registeredDetails}
                      />
                    </ErrorBoundary>
                  )}
                </div>
              }
            />
          </LegacyTitleTooltips>
        </RegisteredModsInputsProvider>

        {!inspectorOpen && inspector}
      </div>

      <DisableSharedModsModal
        collections={pendingDisable?.shared.collections ?? []}
        isOpen={pendingDisable !== undefined}
        sharedCount={pendingDisable?.shared.rows.length ?? 0}
        onClose={cancelPending}
        onDisableAll={() => disablePending(false)}
        onKeepShared={() => disablePending(true)}
      />
    </>
  );
};
