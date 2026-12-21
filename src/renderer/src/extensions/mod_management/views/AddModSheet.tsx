import { webUtils } from "electron";
import React, { type FC, useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { setOpenMainPage } from "@/actions";
import { SheetChrome } from "@/mortex/ui/SheetChrome";
import { Button } from "@/ui/components/button/Button";
import { Icon } from "@/ui/components/icon/Icon";

/** Ouvre la feuille ; `detail` porte les deux façons d'installer, fournies par l'action. */
export const OPEN_ADD_MOD_EVENT = "mortex-open-add-mod";

export interface IAddModHandlers {
  /** Ouvre le sélecteur de fichier puis installe, comme « Installer depuis un fichier ». */
  chooseFile: () => void;
  /** Installe des archives déposées ; rend celles qui n'en sont pas. */
  dropFiles: (paths: string[]) => string[];
  /** Télécharge un lien nxm:// ou web. */
  openLink: (link: string) => void;
}

type Tab = "nexus" | "file" | "link";

/**
 * Flat Mat : la feuille « Ajouter un mod ». Trois chemins, tous ceux de Vortex : Nexus Mods
 * (la page de navigation), un fichier (dépôt ou sélecteur) et un lien.
 */
export const AddModSheet: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [handlers, setHandlers] = useState<IAddModHandlers | undefined>();
  const [tab, setTab] = useState<Tab>("file");
  const [link, setLink] = useState("");
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<string[]>([]);

  useEffect(() => {
    const onOpen = (evt: Event) => {
      setHandlers((evt as CustomEvent<IAddModHandlers>).detail);
      setTab("file");
      setLink("");
      setRejected([]);
    };
    window.addEventListener(OPEN_ADD_MOD_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ADD_MOD_EVENT, onOpen);
  }, []);

  const close = useCallback(() => setHandlers(undefined), []);

  useEffect(() => {
    if (handlers === undefined) {
      return undefined;
    }
    const onKey = (evt: KeyboardEvent) => {
      if (evt.key === "Escape") {
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handlers, close]);

  if (handlers === undefined) {
    return null;
  }

  const trimmed = link.trim();
  const linkValid = /^(nxm|https?):\/\/\S+$/i.test(trimmed);

  const onDrop = (evt: React.DragEvent) => {
    evt.preventDefault();
    setDragging(false);
    const paths = [...evt.dataTransfer.files].map((file) => webUtils.getPathForFile(file));
    const left = handlers.dropFiles(paths.filter((p) => p.length > 0));
    if (left.length === 0) {
      close();
    } else {
      setRejected(left);
    }
  };

  const install = () => {
    if (tab === "link" && linkValid) {
      handlers.openLink(trimmed);
      close();
    }
  };

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "nexus", label: t("Nexus Mods") },
    { id: "file", label: t("File") },
    { id: "link", label: t("Link") },
  ];

  return createPortal(
    <div className="mat-sheet-layer">
      <div className="mat-sheet-scrim" onClick={close} />
      <div aria-label={t("Add a mod")} aria-modal="true" className="mat-sheet" role="dialog">
        <SheetChrome onClose={close} />
        <h3>{t("Add a mod")}</h3>
        <p className="mat-sheet-help">{t("Install from Nexus Mods, a file or a link.")}</p>

        <div className="mat-segmented" role="tablist">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              aria-selected={tab === id}
              className={tab === id ? "on" : undefined}
              role="tab"
              type="button"
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "file" && (
          <div
            className={dragging ? "mat-dropzone over" : "mat-dropzone"}
            onDragLeave={() => setDragging(false)}
            onDragOver={(evt) => {
              evt.preventDefault();
              evt.dataTransfer.dropEffect = "copy";
              setDragging(true);
            }}
            onDrop={onDrop}
          >
            <span className="mat-dropzone-tile">
              <Icon name="download" />
            </span>
            <b>{t("Drop an archive here")}</b>
            <span>{t("ZIP, 7z or RAR · several files at once")}</span>
            {rejected.length > 0 && (
              <span className="mat-dropzone-error">
                {t("Not an archive: {{names}}", {
                  replace: { names: rejected.map((p) => p.split("/").pop()).join(", ") },
                })}
              </span>
            )}
            <Button
              appearance="moderate"
              brand="neutral"
              size="sm"
              onClick={() => {
                close();
                handlers.chooseFile();
              }}
            >
              {t("Choose a file…")}
            </Button>
          </div>
        )}

        {tab === "link" && (
          <div className="mat-sheet-link">
            <input
              ref={(el) => el?.focus()}
              placeholder={t("Paste an nxm:// or web link…")}
              spellCheck={false}
              type="text"
              value={link}
              onChange={(evt) => setLink(evt.target.value)}
              onKeyDown={(evt) => {
                if (evt.key === "Enter") {
                  install();
                }
              }}
            />
            <small>
              {t(
                "An nxm:// link (the “Mod Manager Download” button) downloads straight away; a web link opens in the built-in browser.",
              )}
            </small>
          </div>
        )}

        {tab === "nexus" && (
          <div className="mat-sheet-nexus">
            <p>{t("Browse Nexus Mods inside mORTEX and download with one click.")}</p>
            <Button
              appearance="strong"
              brand="primary"
              className="mat-sheet-primary"
              size="sm"
              onClick={() => {
                close();
                dispatch(setOpenMainPage("Browse Nexus Mods", false));
              }}
            >
              {t("Browse Nexus Mods")}
            </Button>
          </div>
        )}

        <div className="mat-sheet-foot">
          <Button appearance="moderate" brand="neutral" size="sm" onClick={close}>
            {t("Cancel")}
          </Button>
          {tab === "link" && (
            <Button
              appearance="strong"
              brand="primary"
              className="mat-sheet-primary"
              disabled={!linkValid}
              size="sm"
              onClick={install}
            >
              {t("Install")}
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};
