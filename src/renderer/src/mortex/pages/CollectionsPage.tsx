/**
 * La page Collections, au balisage de la maquette validée (gabarit « collPage ») : une carte
 * par collection installée (progression, état, action principale) et une carte pour en
 * ajouter une. « Ouvrir » affiche le détail de Vortex dans la coque, en attendant un écran
 * mORTEX dessiné pour lui.
 */
import { unknownToError } from "@vortex/shared";
import React, {
  type ComponentProps,
  type FC,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { setOpenMainPage } from "@/actions/session";
import { useMainContext } from "@/contexts";
import { setBrowseSection } from "@/extensions/browse_nexus/actions/session";
import CollectionsMainPage from "@/extensions/collections/views/CollectionList";

import { type ICollectionCard, useCollections } from "../engine/useCollections";
import { I } from "../ui/icons";
import { Button, FloatingMenu, PageHeader, Pill, type PillKind } from "../ui/kit";

type IProps = ComponentProps<typeof CollectionsMainPage>;

/** Les initiales du nom, comme la bannière de la maquette (« Immersion et survie » → « IS »). */
function mono(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .trim()
    .split(/\s+/);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}

export const CollectionsPage: FC<IProps> = (props) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const dispatch = useDispatch();
  const { cards, gameId } = useCollections(props.driver);
  const [opened, setOpened] = useState<string>();
  const [menu, setMenu] = useState<{ card: ICollectionCard; at: { x: number; y: number } }>();
  const closeMenu = useCallback(() => setMenu(undefined), []);
  const embed = useRef<HTMLDivElement>(null);

  const browse = useCallback(() => {
    dispatch(setBrowseSection("collections"));
    dispatch(setOpenMainPage("Browse Nexus Mods", false));
  }, [dispatch]);

  // le détail de Vortex s'ouvre sur la collection choisie ; son bouton retour ramène aux cartes
  useEffect(() => {
    if (opened === undefined) return undefined;
    api.events.emit("view-collection", opened);
    const node = embed.current;
    const onClick = (evt: MouseEvent) => {
      if (evt.target instanceof Element && evt.target.closest(".collection-back-btn") !== null) {
        evt.preventDefault();
        evt.stopPropagation();
        setOpened(undefined);
      }
    };
    node?.addEventListener("click", onClick, true);
    return () => node?.removeEventListener("click", onClick, true);
  }, [api, opened]);

  // un lien collé (⌘V) hors d'un champ : nxm:// lance l'installation, un lien web s'ouvre dans le navigateur intégré
  useEffect(() => {
    if (opened !== undefined) return undefined;
    const onPaste = (evt: ClipboardEvent) => {
      if (evt.target instanceof HTMLElement && evt.target.closest("input, textarea") !== null)
        return;
      const text = evt.clipboardData?.getData("text").trim() ?? "";
      if (/^nxm:\/\/\S+$/i.test(text))
        api.events.emit("start-download", [text], {}, undefined, () => null);
      else if (/^https?:\/\/\S+$/i.test(text))
        api.events.emit("browse-download-url", text, () => null);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [api, opened]);

  const addCollection = async () => {
    const result = await api.showDialog(
      "question",
      t("Add a collection"),
      {
        text: t("Paste the collection's nxm:// link, or its Nexus Mods page address."),
        input: [{ id: "link", label: t("Link"), value: "" }],
      },
      [
        { label: t("Cancel") },
        { label: t("Browse Nexus Mods") },
        { label: t("Add"), default: true },
      ],
    );
    if (result.action === t("Browse Nexus Mods")) return browse();
    if (result.action !== t("Add")) return undefined;
    const link = (result.input?.link ?? "").trim();
    if (/^nxm:\/\/\S+$/i.test(link))
      api.events.emit("start-download", [link], {}, undefined, () => null);
    else if (/^https?:\/\/\S+$/i.test(link))
      api.events.emit("browse-download-url", link, () => null);
    return undefined;
  };

  const remove = (card: ICollectionCard) => {
    void Promise.resolve(props.onRemoveCollection(gameId, card.id, false)).catch((err: unknown) =>
      api.showErrorNotification("Failed to remove collection", unknownToError(err)),
    );
  };

  const pill = (
    card: ICollectionCard,
  ): { kind: PillKind; icon?: "check" | "up"; label: string } => {
    switch (card.status) {
      case "installing":
        return { kind: "upd", label: t("Installation in progress") };
      case "incomplete":
        return { kind: "upd", label: t("Installation not finished") };
      case "update":
        return { kind: "upd", icon: "up", label: t("Update") };
      default:
        return { kind: "ok", icon: "check", label: t("Up to date") };
    }
  };

  const primary = (card: ICollectionCard) => {
    switch (card.status) {
      case "installing":
        return (
          <Button onClick={() => api.events.emit("pause-collection", gameId, card.id, "user")}>
            {t("Pause the installation")}
          </Button>
        );
      case "incomplete":
        return (
          <Button onClick={() => api.events.emit("resume-collection", gameId, card.id)}>
            {t("Continue the installation")}
          </Button>
        );
      case "update":
        return <Button onClick={() => setOpened(card.id)}>{t("Update collection")}</Button>;
      default:
        return <Button onClick={() => setOpened(card.id)}>{t("Open")}</Button>;
    }
  };

  if (opened !== undefined) {
    return (
      <div ref={embed} className="mx-page mx-own mx-vortex-embed">
        <CollectionsMainPage {...props} />
      </div>
    );
  }

  const updates = cards.filter((c) => c.status === "update").length;
  const sub = [
    t("{{count}} installed", { count: cards.length }),
    updates > 0 ? t("{{count}} update available", { count: updates }) : undefined,
  ]
    .filter((part) => part !== undefined)
    .join(" · ");

  return (
    <div className="mx-page mx-own">
      <PageHeader sub={sub} title={t("Collections")}>
        <Button icon="globe" primary onClick={browse}>
          {t("Browse")}
        </Button>
      </PageHeader>

      <div className="mx-cgrid mx-scroll">
        {cards.map((card) => {
          const state = pill(card);
          const percent = card.total === 0 ? 100 : Math.round((card.installed / card.total) * 100);
          return (
            <div
              key={card.id}
              className="mx-cc"
              onContextMenu={(evt) => {
                evt.preventDefault();
                setMenu({ card, at: { x: evt.clientX, y: evt.clientY } });
              }}
            >
              <div className="mx-ban">{mono(card.name)}</div>
              <div className="mx-bd">
                <div className="mx-row">
                  <h4 className="mx-nm" title={card.name}>
                    {card.name}
                  </h4>
                  <button
                    aria-label={t("More")}
                    className="mx-ibtn mx-rowib"
                    type="button"
                    onClick={(evt) => {
                      evt.stopPropagation();
                      const box = evt.currentTarget.getBoundingClientRect();
                      setMenu({ card, at: { x: box.right, y: box.bottom + 4 } });
                    }}
                  >
                    <I name="more" />
                  </button>
                </div>
                <div className="mx-meta">
                  {t("{{count}} mods", { count: card.total })} ·{" "}
                  {card.editable
                    ? t("Your collection")
                    : card.fromNexus
                      ? "Nexus Mods"
                      : t("Local")}
                </div>
                <div>
                  <Pill icon={state.icon} kind={state.kind}>
                    {state.label}
                  </Pill>
                </div>
                <div className="mx-prog mx-s">
                  <i style={{ width: `${percent}%` }} />
                </div>
                <div className="mx-meta mx-tnum">
                  {card.installed >= card.total
                    ? t("All mods installed")
                    : t("{{installed}} of {{count}} mods installed", {
                        installed: card.installed,
                        count: card.total,
                      })}
                </div>
                {primary(card)}
              </div>
            </div>
          );
        })}
        <button className="mx-cc mx-add" type="button" onClick={() => void addCollection()}>
          <span className="mx-tile">
            <I name="plus" />
          </span>
          <b style={{ color: "var(--strong)" }}>{t("Add a collection")}</b>
          <span>{t("Paste a link or browse Nexus Mods.")}</span>
        </button>
      </div>

      {menu !== undefined && (
        <FloatingMenu
          at={menu.at}
          items={[
            { label: t("Open"), onSelect: () => setOpened(menu.card.id) },
            ...(menu.card.editable
              ? []
              : [
                  "sep" as const,
                  { label: t("Remove…"), danger: true, onSelect: () => remove(menu.card) },
                ]),
          ]}
          onClose={closeMenu}
        />
      )}
    </div>
  );
};
