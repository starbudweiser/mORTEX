import path from "path";

import React, { type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import { resolveCategoryName } from "@/extensions/category_management/util/retrieveCategoryPath";
import type { IState } from "@/types/IState";
import { Button } from "@/ui/components/button/Button";
import { Image } from "@/ui/components/image/Image";
import { getCurrentLanguage } from "@/util/i18n";
import { bytesToString } from "@/util/util";

import { ModSaves } from "../../../../mortex/shell/ModSaves";
import { ModAssistant } from "../../../mortex_assistant/ModAssistant";
import { ModCrashes } from "../../../mortex_crashes/ModCrashes";
import type { IModWithState } from "../../types/IModProps";
import { modHasUpdate } from "../../util/mod_has_update/modHasUpdate";
import { modAuthor } from "../mod_author/ModAuthor";
import { ModStatusPill } from "../mod_status_pill/ModStatusPill";

interface IModInspectorProps {
  /** The mod it's about. */
  mod: IModWithState;
  /** The name its row shows, for a mod without its page's title. */
  name: string;
  /** Opens its page on Nexus Mods; unset when it has none. */
  onOpenNexus?: () => void;
  /** Shows its folder in the Finder; unset when it isn't installed. */
  onOpenFolder?: () => void;
  /** Opens the file conflict editor; unset when the mod has no conflicts. */
  onOpenConflicts?: () => void;
  /** Closes the panel, from its button or Escape. */
  onClose: () => void;
  /** Whether the mod is enabled in the profile; the Flat Mat panel offers to flip it. */
  enabled?: boolean;
  /** Enables or disables the mod. Unset: the panel doesn't offer it. */
  onToggleEnabled?: () => void;
  /** Starts the mod's removal, which asks first. Unset: the panel doesn't offer it. */
  onUninstall?: () => void;
}

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </>
);

/**
 * mORTEX : la fiche d'un mod, ancrée à droite de la liste comme l'inspecteur des Plugins (le
 * panneau de détails de l'ancienne interface) : image, version, auteur, catégorie, source,
 * archive et dossier, avec de quoi ouvrir sa page Nexus Mods. En lecture seule.
 */
export const ModInspector = ({
  mod,
  name,
  onOpenNexus,
  onOpenFolder,
  onOpenConflicts,
  onClose,
  enabled,
  onToggleEnabled,
  onUninstall,
}: IModInspectorProps) => {
  const { t } = useTranslation(["common"]);
  const matSkin = useSelector((state: IState) => state.settings.window?.matSkin === true);
  const attributes = mod.attributes ?? {};

  const archive = useSelector((state: IState) =>
    mod.archiveId === undefined ? undefined : state.persistent.downloads.files[mod.archiveId],
  );
  const category = useSelector((state: IState) =>
    attributes.category === undefined ? "" : resolveCategoryName(attributes.category, state),
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const author = modAuthor(mod);
  const nexusId =
    attributes.source === "nexus" && attributes.modId !== undefined
      ? [attributes.modId, attributes.fileId].filter((id) => id !== undefined).join(" / ")
      : undefined;
  const installed =
    attributes.installTime === undefined
      ? undefined
      : new Date(attributes.installTime).toLocaleString(getCurrentLanguage(), {
          dateStyle: "medium",
          timeStyle: "short",
        });
  let source: string = t("Local file");
  if (attributes.source === "nexus") {
    source = "Nexus Mods";
  } else if (attributes.source === "website") {
    source = t("Website");
  }

  const title = attributes.modName || name;
  const subtitle = [attributes.version, matSkin ? category : author].filter(Boolean).join(" · ");
  const initials = title
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();

  return (
    <aside
      aria-label={t("Mod information")}
      className={matSkin ? "mortex-inspector mat-inspector" : "mortex-inspector"}
    >
      <div className="mortex-inspector-head">
        {matSkin && (
          <span aria-hidden="true" className="mat-inspector-tile">
            {attributes.pictureUrl ? (
              <Image
                alt=""
                className="mat-inspector-tile-picture"
                fallbackIcon="broken_image"
                fit="cover"
                imageType="mod"
                src={attributes.pictureUrl}
              />
            ) : (
              initials
            )}
          </span>
        )}
        {matSkin ? (
          <div className="mat-inspector-title">
            <h4>{title}</h4>
            {!!subtitle && <small>{subtitle}</small>}
          </div>
        ) : (
          <h4>{title}</h4>
        )}
        <Button
          appearance="weak"
          aria-label={t("Close")}
          brand="neutral"
          leftIcon="close"
          size="sm"
          onClick={onClose}
        />
      </div>

      {!!subtitle && !matSkin && <small>{subtitle}</small>}

      {matSkin && (
        <div className="mat-inspector-state">
          <ModStatusPill mod={mod} />
        </div>
      )}

      {matSkin && <ModSaves modId={mod.id} />}

      {matSkin && modHasUpdate(mod) && (
        <p className="mat-inspector-note">{t("A newer version is available on Nexus Mods.")}</p>
      )}

      {matSkin && enabled === false && (
        <p className="mat-inspector-note">
          {t("Disabled: its files are not in the game, but nothing is deleted.")}
        </p>
      )}

      {!!attributes.pictureUrl && !matSkin && (
        <Image
          alt=""
          className="mortex-inspector-picture"
          fallbackIcon="broken_image"
          fit="cover"
          imageType="mod"
          src={attributes.pictureUrl}
        />
      )}

      {!!attributes.shortDescription?.trim() && <p>{attributes.shortDescription}</p>}

      <dl className="mortex-inspector-fields">
        {!!category && !matSkin && <Field label={t("Category")}>{category}</Field>}
        {!!author && matSkin && <Field label={t("Author")}>{author}</Field>}
        <Field label={t("Source")}>{source}</Field>
        {!!nexusId && <Field label={t("Nexus ID")}>{nexusId}</Field>}
        {!!installed && <Field label={t("Installed")}>{installed}</Field>}
        {!!archive?.localPath && (
          <Field label={t("Archive")}>
            {path.basename(archive.localPath)}
            {!!archive.size && ` (${bytesToString(archive.size)})`}
          </Field>
        )}
        {!!mod.installationPath && <Field label={t("Folder")}>{mod.installationPath}</Field>}
        {!!attributes.notes && <Field label={t("Notes")}>{attributes.notes}</Field>}
      </dl>

      <ModCrashes mod={mod} onOpenConflicts={onOpenConflicts} />

      <ModAssistant mod={mod} onOpenConflicts={onOpenConflicts} />

      <div className="mortex-inspector-actions">
        {onOpenNexus !== undefined && (
          <Button
            className="mat-inspector-primary"
            leftIcon="open_in_new"
            size="sm"
            onClick={onOpenNexus}
          >
            {t("Open on Nexus Mods")}
          </Button>
        )}
        {matSkin && onToggleEnabled !== undefined && (
          <Button appearance="moderate" brand="neutral" size="sm" onClick={onToggleEnabled}>
            {enabled === false ? t("Enable") : t("Disable")}
          </Button>
        )}
        {onOpenFolder !== undefined && (
          <Button appearance="moderate" brand="neutral" size="sm" onClick={onOpenFolder}>
            {t("Show in Finder")}
          </Button>
        )}
        {matSkin && onUninstall !== undefined && (
          <Button
            appearance="weak"
            brand="neutral"
            className="mat-inspector-danger"
            size="sm"
            onClick={onUninstall}
          >
            {t("Uninstall…")}
          </Button>
        )}
      </div>
    </aside>
  );
};
