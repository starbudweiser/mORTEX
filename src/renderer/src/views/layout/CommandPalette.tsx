import React, { type FC, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { setOpenMainPage } from "@/actions";
import { useBackdrop } from "@/mortex/ui/backdrop";
import type { IState } from "@/types/IState";
import { Icon } from "@/ui/components/icon/Icon";
import { activeGameId as activeGameIdSelector } from "@/util/selectors";
import { useSpineContext } from "@/views/components/Spine/SpineContext";

import { MAT_GROUPS } from "./menu/Menu";

/** Événement qui ouvre la palette : le champ « Aller à… » de l'en-tête l'envoie. */
export const OPEN_PALETTE_EVENT = "mortex-open-palette";

interface PaletteEntry {
  key: string;
  label: string;
  group: string;
  run: () => void;
}

const MAX_MODS = 6;

/** Les pages dans l'ordre de la barre latérale ; une page d'extension passe après. */
const PAGE_ORDER = MAT_GROUPS.flatMap((group) => group.ids);
const rankOf = (id: string): number => {
  const index = PAGE_ORDER.indexOf(id);
  return index === -1 ? PAGE_ORDER.length : index;
};

/** Sans accents ni majuscules : « telechargements » retrouve « Téléchargements ». */
const fold = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/**
 * mORTEX, nouvelle interface (Flat Mat) : palette ⌘K. Saute à une page ou à un mod installé sans
 * passer par la barre latérale. Elle ne fait que naviguer, jamais de modification.
 */
export const CommandPalette: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { homePages, gamePages, selectDownloads } = useSpineContext();
  const gameId = useSelector(activeGameIdSelector);
  const mods = useSelector((state: IState) =>
    gameId === undefined ? undefined : state.persistent.mods[gameId],
  );

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  useBackdrop(paletteRef, open);
  const listRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);

  // ⌘K (ou Ctrl + K) ouvre et ferme ; le champ de l'en-tête l'ouvre aussi
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setIndex(0);
      inputRef.current?.focus();
    }
  }, [open]);

  const pageEntries = useMemo<PaletteEntry[]>(() => {
    const group = t("Pages");
    const pages: Array<{ rank: number; entry: PaletteEntry }> = [...gamePages, ...homePages].map(
      (page) => ({
        rank: rankOf(page.id),
        entry: {
          key: `page:${page.id}`,
          label: page.id === "Dashboard" ? t("Home") : t(page.title, { ns: page.namespace }),
          group,
          run: () => {
            dispatch(setOpenMainPage(page.id, false));
          },
        },
      }),
    );
    pages.push({
      // Téléchargements suit « Parcourir Nexus Mods », comme dans la barre latérale
      rank: rankOf("Browse Nexus Mods") + 0.5,
      entry: { key: "downloads", label: t("Downloads"), group, run: () => selectDownloads(gameId) },
    });
    // mORTEX : brancher un agent IA (serveur MCP intégré)
    pages.push({
      rank: 10_000,
      entry: {
        key: "agents",
        label: t("Connect an AI agent…"),
        group: t("Actions"),
        run: () => window.dispatchEvent(new Event("mortex-open-agents")),
      },
    });
    if (gameId === "skyrimse") {
      pages.push({
        rank: 10_001,
        entry: {
          key: "skse",
          label: t("Check the SKSE plugins…"),
          group: t("Actions"),
          run: () => window.dispatchEvent(new Event("mortex-open-skse")),
        },
      });
    }
    return pages.sort((a, b) => a.rank - b.rank).map((page) => page.entry);
  }, [gamePages, homePages, t, dispatch, selectDownloads, gameId]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const needle = fold(query.trim());
    const pages = pageEntries.filter(
      (entry) => needle === "" || fold(entry.label).includes(needle),
    );
    if (needle.length < 2 || mods === undefined) {
      return pages;
    }
    const group = t("Mods");
    const found: PaletteEntry[] = [];
    for (const mod of Object.values(mods)) {
      if (mod?.state !== "installed") continue;
      const attributes = (mod.attributes ?? {}) as Record<string, unknown>;
      const name =
        [attributes.customFileName, attributes.logicalFileName].find(
          (value): value is string => typeof value === "string" && value !== "",
        ) ?? mod.id;
      if (fold(name).includes(needle)) {
        found.push({
          key: `mod:${mod.id}`,
          label: name,
          group,
          run: () => dispatch(setOpenMainPage("Mods", false)),
        });
        if (found.length >= MAX_MODS) break;
      }
    }
    return [...found, ...pages];
  }, [query, pageEntries, mods, t, dispatch]);

  // la ligne choisie reste visible quand on descend avec les flèches
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [index, entries]);

  if (!open) {
    return null;
  }

  const choose = (entry: PaletteEntry | undefined) => {
    if (entry === undefined) return;
    close();
    entry.run();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setIndex((value) => (entries.length === 0 ? 0 : (value + 1) % entries.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setIndex((value) =>
        entries.length === 0 ? 0 : (value - 1 + entries.length) % entries.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(entries[index]);
    }
  };

  let lastGroup = "";
  return createPortal(
    <div className="mat-palette-scrim" onMouseDown={close}>
      <div
        ref={paletteRef}
        aria-label={t("Go to…")}
        className="mat-palette"
        data-testid="command-palette"
        role="dialog"
        onKeyDown={onKeyDown}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mat-palette-query">
          <Icon name="search" />
          <input
            aria-label={t("Go to…")}
            placeholder={t("Go to…")}
            ref={inputRef}
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setIndex(0);
            }}
          />
          <kbd>esc</kbd>
        </div>

        <div className="mat-palette-list" ref={listRef} role="listbox">
          {entries.length === 0 && <div className="mat-palette-empty">{t("No result")}</div>}
          {entries.map((entry, position) => {
            const heading = entry.group !== lastGroup ? entry.group : undefined;
            lastGroup = entry.group;
            return (
              <React.Fragment key={entry.key}>
                {heading !== undefined && <div className="mat-palette-group">{heading}</div>}
                <div
                  aria-selected={position === index}
                  className="mat-palette-item"
                  role="option"
                  onClick={() => choose(entry)}
                  onMouseMove={() => position !== index && setIndex(position)}
                >
                  {entry.label}
                </div>
              </React.Fragment>
            );
          })}
        </div>

        <div className="mat-palette-hint">
          <span>
            <kbd>↵</kbd>
            {t("Open")}
          </span>
          <span>
            <kbd>esc</kbd>
            {t("Close")}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
};
