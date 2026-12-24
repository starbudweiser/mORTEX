/**
 * « Avant d'installer … » (écrans « fomodskse » et « fomodnone » de la maquette) : une DLL SKSE
 * que l'installateur FOMOD s'apprête à poser ne se chargera pas sur ce jeu. Rien n'est encore
 * copié ; l'utilisateur prend la version faite pour son jeu, installe quand même, installe sans
 * la DLL, revient aux choix ou annule.
 */
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  archiveFolder,
  type FomodSkseChoice,
  type IFomodDllIssue,
  type IFomodSkseRequest,
  subscribeFomodSkse,
} from "../engine/fomodSkse";
import { Button, Pill } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";
import { skseReason } from "./SkseSheet";

type TFn = (key: string, options?: Record<string, unknown>) => string;

const tile = (file: string) =>
  file
    .replace(/\.[^.]+$/, "")
    .slice(0, 2)
    .toUpperCase();

const fileName = (source: string) => source.replace(/\\/g, "/").split("/").pop() ?? source;

/** Pourquoi la DLL choisie ne se chargera pas, et pourquoi l'installateur l'a quand même prise. */
function issueText(t: TFn, issue: IFomodDllIssue, request: IFomodSkseRequest): string {
  const p = issue.plugin;
  const supports = p.supports ?? [];
  const reason =
    p.reason === "versionList"
      ? t(
          "This DLL is written for Skyrim {{versions}}. Your game is {{game}}: SKSE {{skse}} will skip it.",
          { versions: supports.join(", ") || "?", game: request.game, skse: request.skse ?? "?" },
        )
      : skseReason(t, p, { game: request.game, skse: request.skse });
  if (issue.alternative === undefined || p.reason !== "versionList" || supports.length !== 1) {
    return reason;
  }
  return `${reason} ${t(
    "The installer most likely picked it because its version check only means “{{version}} or newer”.",
    { version: supports[0] },
  )}`;
}

const origin = (t: TFn, source: string, chosen: boolean) => {
  const folder = archiveFolder(source);
  if (chosen) {
    return folder === ""
      ? t("From the archive root · picked by the installer")
      : t("From “{{folder}}” · picked by the installer", { folder });
  }
  return folder === ""
    ? t("From the archive root · in the same archive")
    : t("From “{{folder}}” · in the same archive", { folder });
};

export const FomodSkseSheet: FC = () => {
  const { t } = useTranslation();
  const [queue, setQueue] = useState<IFomodSkseRequest[]>([]);
  useEffect(() => subscribeFomodSkse(setQueue), []);
  const request = queue[0];
  if (request === undefined) return null;

  const choose = (choice: FomodSkseChoice) => request.resolve(choice);
  const swappable = request.issues.some((i) => i.alternative !== undefined);
  const title = t("Before installing {{mod}}", { mod: request.modName });

  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" />
      <div className="mx-sheet mx-flo" role="dialog" aria-label={title}>
        <SheetChrome onClose={() => choose("cancel")} />
        <h3>{title}</h3>
        <div className="mx-help">
          {t(
            "Your choices in the installer are made. Nothing is copied yet: mORTEX read the SKSE DLLs the installer is about to place.",
          )}
        </div>
        <div className="mx-fixes mx-agentlist">
          {request.issues.map((issue) => (
            <React.Fragment key={issue.source}>
              <div className="mx-fix">
                <div className="mx-fh">
                  <span className="mx-tile">DL</span>
                  <b className="mx-nm">
                    {fileName(issue.source)}
                    <small className="mx-fsub">{origin(t, issue.source, true)}</small>
                  </b>
                  <Pill icon="warn" kind="conf">
                    {t("Will not load")}
                  </Pill>
                </div>
                <p>{issueText(t, issue, request)}</p>
                {issue.alternative === undefined && request.modPage !== undefined && (
                  <div className="mx-acts">
                    <Button onClick={() => window.api.shell.openUrl(request.modPage!)}>
                      {t("Show the mod")}
                    </Button>
                  </div>
                )}
              </div>
              {issue.alternative !== undefined && (
                <div className="mx-fix">
                  <div className="mx-fh">
                    <span className="mx-tile">DL</span>
                    <b className="mx-nm">
                      {fileName(issue.alternative.source)}
                      <small className="mx-fsub">
                        {origin(t, issue.alternative.source, false)}
                      </small>
                    </b>
                    <Pill icon="check" kind="ok">
                      {t("Made for your game")}
                    </Pill>
                  </div>
                  <p>
                    {t(
                      "The archive also holds a version for {{game}}. mORTEX can install it instead, without changing your other choices.",
                      { game: request.game },
                    )}
                  </p>
                </div>
              )}
            </React.Fragment>
          ))}
          {!swappable && request.otherCount > 0 && (
            <div className="mx-fix">
              <div className="mx-fh">
                <span className="mx-tile">{tile(request.otherFiles[0] ?? "")}</span>
                <b className="mx-nm">
                  {t("The rest of the mod")}
                  <small className="mx-fsub">
                    {request.otherCount > request.otherFiles.length
                      ? t("{{files}} and {{count}} more files", {
                          files: request.otherFiles.join(", "),
                          count: request.otherCount - request.otherFiles.length,
                        })
                      : request.otherFiles.join(", ")}
                  </small>
                </b>
                <Pill icon="check" kind="ok">
                  {t("Installs normally")}
                </Pill>
              </div>
              <p>
                {t(
                  "These files can install on their own, but without the DLL the mod does nothing in the game.",
                )}
              </p>
            </div>
          )}
        </div>
        <div className="mx-foot">
          {swappable ? (
            <>
              <Button onClick={() => choose("back")}>{t("Back to the choices")}</Button>
              <Button onClick={() => choose("keep")}>{t("Install anyway")}</Button>
              <Button primary onClick={() => choose("swap")}>
                {t("Take the version for {{game}}", { game: request.game })}
              </Button>
            </>
          ) : (
            <>
              <Button onClick={() => choose("keep")}>{t("Install anyway")}</Button>
              <Button onClick={() => choose("skipDll")}>{t("Install without the DLL")}</Button>
              <Button primary onClick={() => choose("cancel")}>
                {t("Cancel the installation")}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
