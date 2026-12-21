import { webUtils } from "electron";
/**
 * La page Extensions : une ligne par extension (nom, auteur et description, version, état),
 * un interrupteur pour l'activer ou la désactiver, la recommandation sur Nexus, et le retrait des
 * extensions ajoutées. En tête : recharger la liste, parcourir le catalogue, afficher ou non les
 * extensions livrées avec mORTEX. En pied : une zone où déposer (ou choisir) un fichier
 * d'extension. La logique est celle de la page d'origine (extension_manager/useExtensionManager).
 */
import React, { type DragEvent, type FC, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import { setDialogVisible } from "@/actions";
import { useMainContext } from "@/contexts";
import { SITE_GAME_ID } from "@/extensions/gamemode_management/constants";
import { EndorseModButton } from "@/extensions/nexus_integration/views/endorse_mod_button/EndorseModButton";
import type { IExtensionWithState } from "@/types/extensions";
import { relaunch } from "@/util/commandLine";

import { renderLoadFailure } from "../../extensions/extension_manager/tableAttributes";
import {
  type IExtensionManagerProps,
  useExtensionManager,
} from "../../extensions/extension_manager/useExtensionManager";
import { I } from "../ui/icons";
import { Button, PageHeader, Pill, Switch, useSizeScale, VirtualRows } from "../ui/kit";

export const ExtensionsPage: FC<IExtensionManagerProps> = ({
  localState,
  onRefresh,
  updateExtensions,
}) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const dispatch = useDispatch();
  const sizeScale = useSizeScale();
  const manager = useExtensionManager({ localState, updateExtensions });
  const [dragOver, setDragOver] = useState(false);

  const rows = useMemo(
    () =>
      Object.entries(manager.extensionsWithState)
        .map(([id, ext]) => ({ id, ext }))
        .sort((a, b) => a.ext.name.localeCompare(b.ext.name)),
    [manager.extensionsWithState],
  );

  const failureText = (ext: IExtensionWithState) =>
    ext.loadFailures.map((fail) => renderLoadFailure(t, fail)).join("\n");

  const onDrop = (evt: DragEvent) => {
    evt.preventDefault();
    setDragOver(false);
    const paths = Array.from(evt.dataTransfer.files)
      .map((file) => webUtils.getPathForFile(file))
      .filter((path) => path.length > 0);
    if (paths.length > 0) manager.dropExtension("files", paths);
  };

  const chooseFile = () => {
    void api.selectFile({ title: t("Select extension file") }).then((filePath) => {
      if (filePath !== undefined) manager.dropExtension("files", [filePath]);
    });
  };

  return (
    <div className="mx-page mx-own">
      <PageHeader
        sub={t("Manage extensions that add features and game support to mORTEX.")}
        title={t("Extensions")}
      >
        <Button icon="refresh" onClick={onRefresh}>
          {t("Update extensions")}
        </Button>
        <Button icon="plus" onClick={() => dispatch(setDialogVisible("browse-extensions"))}>
          {t("Browse extensions")}
        </Button>
        <Button
          icon={manager.showBundled ? "check" : undefined}
          onClick={() => manager.setShowBundled(!manager.showBundled)}
        >
          {t("Show bundled extensions")}
        </Button>
      </PageHeader>

      {manager.restartNeeded && (
        <div className="mx-note mx-warn mx-cexnote">
          <I name="warn" />
          <span>{t("You need to restart mORTEX to apply changes.")}</span>
          <Button onClick={() => relaunch()}>{t("Restart mORTEX")}</Button>
        </div>
      )}

      <div className="mx-tbl">
        <VirtualRows
          items={rows}
          renderRow={({ id, ext }, index) => {
            const failed = ext.enabled === "failed";
            const on = ext.enabled === true;
            return (
              <div
                key={id}
                className={index % 2 === 1 ? "mx-tr mx-tall mx-cex mx-odd" : "mx-tr mx-tall mx-cex"}
              >
                <div className="mx-t2">
                  <span className="mx-nm" title={ext.name}>
                    {ext.name}
                  </span>
                  <small className="mx-nm" title={ext.description}>
                    {[ext.author, ext.description].filter(Boolean).join(" · ")}
                  </small>
                </div>
                <span className="mx-muted mx-tnum mx-nm" title={ext.version}>
                  {ext.version}
                </span>
                {failed ? (
                  <Pill icon="warn" kind="conf" title={failureText(ext)}>
                    {t("Failed")}
                  </Pill>
                ) : (
                  <Pill icon={on ? "check" : undefined} kind={on ? "ok" : "off"}>
                    {on ? t("Enabled") : t("Disabled")}
                  </Pill>
                )}
                <Switch
                  disabled={failed}
                  label={t("Enable {{name}}", { name: ext.name })}
                  on={on}
                  onChange={(enabled) => manager.setEnabled(ext.name, enabled)}
                />
                <span className="mx-cexendorse">
                  {!!ext.modId && (
                    <EndorseModButton
                      endorsedStatus={ext.endorsed || "Undecided"}
                      gameId={SITE_GAME_ID}
                      modId={ext.modId.toString()}
                      t={t}
                      onEndorseMod={manager.endorse}
                    />
                  )}
                </span>
                {ext.bundled ? (
                  <span />
                ) : (
                  <button
                    aria-label={t("Remove {{name}}", { name: ext.name })}
                    className="mx-ibtn mx-rowib"
                    title={t("Remove")}
                    type="button"
                    onClick={() => manager.remove([id])}
                  >
                    <I name="x" />
                  </button>
                )}
              </div>
            );
          }}
          rowHeight={56 * sizeScale}
        />
      </div>

      <div
        className={`mx-drop${dragOver ? " mx-over" : ""}`}
        role="button"
        tabIndex={0}
        onClick={chooseFile}
        onDragLeave={() => setDragOver(false)}
        onDragOver={(evt) => {
          evt.preventDefault();
          setDragOver(true);
        }}
        onDrop={onDrop}
        onKeyDown={(evt) => {
          if (evt.key === "Enter" || evt.key === " ") chooseFile();
        }}
      >
        <I name="down" />
        <span>{t("Drop an extension file here, or click to choose one.")}</span>
      </div>
    </div>
  );
};
