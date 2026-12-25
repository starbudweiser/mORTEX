/**
 * Écrans « R1 » et « R2 » de la maquette version-jeu : la feuille « Steam a mis Skyrim à jour »
 * quand SkyrimSE.exe n'est aucune des versions gardées, et « Remettre Skyrim … ? ».
 */
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import { useMainContext } from "@/contexts";
import { activeGameId } from "@/util/selectors";

import { useKeepVersionAfterPlay } from "../engine/gameVersions/useGameVersions";
import {
  checkGameVersion,
  type IRestoreRequest,
  type IUpdatedRequest,
  subscribeVersionGuard,
} from "../engine/gameVersions/versionGuard";
import { count, dayTime, size } from "../ui/format";
import { I } from "../ui/icons";
import { Button } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";

const UpdatedSheet: FC<{ request: IUpdatedRequest }> = ({ request }) => {
  const { t } = useTranslation();
  const { now, kept, stats } = request;
  const later = () => request.resolve("later");
  const title = t("Steam updated Skyrim");
  // seules comptent les DLL qui se chargeaient avec la copie gardée
  const broken = Math.max(0, stats.kept.loads - stats.now.loads);
  const when = kept.lastGood ?? kept.created;
  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={later} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome onClose={later} />
        <h3>{now.steam ? title : t("Skyrim has changed")}</h3>
        <p className="mx-help">
          {t("SkyrimSE.exe has changed since your last game, on {{when}}.", {
            when: dayTime(when, t),
          })}
        </p>
        <div className="mx-kv">
          <div>
            <span>{t("Before")}</span>
            <b>
              {t("{{version}} · kept on {{when}}", {
                version: kept.version,
                when: dayTime(kept.created, t),
              })}
            </b>
          </div>
          <div>
            <span>{t("Now")}</span>
            <b>{now.version}</b>
          </div>
        </div>
        {!stats.now.skseRuns || broken > 0 ? (
          <div className="mx-note mx-conf">
            <I name="warn" />
            <div>
              {!stats.now.skseRuns && broken > 0
                ? t(
                    "With {{version}}, SKSE {{skse}} does not start, and {{count}} of your {{total}} DLLs will not load until their authors update them.",
                    {
                      version: now.version,
                      skse: now.skse ?? "",
                      count: broken,
                      n: count(broken),
                      total: stats.now.total,
                    },
                  )
                : !stats.now.skseRuns
                  ? t("With {{version}}, SKSE {{skse}} does not start.", {
                      version: now.version,
                      skse: now.skse ?? "",
                    })
                  : t(
                      "With {{version}}, {{count}} of your {{total}} DLLs will not load until their authors update them.",
                      {
                        version: now.version,
                        count: broken,
                        n: count(broken),
                        total: stats.now.total,
                      },
                    )}
            </div>
          </div>
        ) : (
          <div className="mx-note mx-ok">
            <I name="check" />
            <div>
              {t("SKSE and your {{count}} DLLs still load with {{version}}.", {
                count: stats.now.loads,
                n: count(stats.now.loads),
                version: now.version,
              })}
            </div>
          </div>
        )}
        <div className="mx-note mx-ok">
          <I name="clock" />
          <div>
            {t(
              "Putting {{kept}} back keeps {{now}} first in the Time Machine: you can come back to it in one click.",
              { kept: kept.version, now: now.version },
            )}
          </div>
        </div>
        <div className="mx-foot mx-even">
          {request.fromPlay ? (
            <Button onClick={() => request.resolve("play")}>{t("Play anyway")}</Button>
          ) : (
            <Button onClick={() => request.resolve("play")}>
              {t("Keep {{version}}", { version: now.version })}
            </Button>
          )}
          <Button icon="undo" primary onClick={() => request.resolve("restore")}>
            {t("Put {{version}} back…", { version: kept.version })}
          </Button>
        </div>
      </div>
    </div>
  );
};

const RestoreSheet: FC<{ request: IRestoreRequest }> = ({ request }) => {
  const { t } = useTranslation();
  const { now, kept, files } = request;
  const canSteam = now.steam && now.autoUpdate !== "launch";
  const [steamLaunchOnly, setSteamLaunchOnly] = useState(canSteam);
  const cancel = () => request.resolve({ restore: false, steamLaunchOnly: false });
  const title = t("Put Skyrim {{version}} back?", { version: kept.version });
  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={cancel} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome onClose={cancel} />
        <h3>{title}</h3>
        <p className="mx-help">
          {files.length === 0
            ? t("The game files are already those of {{version}}.", { version: kept.version })
            : t(
                "These {{count}} files differ between {{now}} and the copy kept on {{when}}: mORTEX puts them back in the game folder. Your mods and savegames do not move.",
                {
                  count: files.length,
                  n: count(files.length),
                  now: now.version ?? "?",
                  when: dayTime(kept.created, t),
                },
              )}
        </p>
        {files.length > 0 && (
          <div className="mx-scr mx-files">
            {files.map((f) => (
              <div key={f.rel}>
                <span>{f.rel}</span>
                <b>{size(f.size)}</b>
              </div>
            ))}
          </div>
        )}
        <div className="mx-note mx-ok">
          <I name="clock" />
          <div>
            {t("{{version}} is kept first in the Time Machine: you can come back to it.", {
              version: now.version ?? "?",
            })}
          </div>
        </div>
        {canSteam && (
          <>
            <label className="mx-chkrow">
              <input
                checked={steamLaunchOnly}
                type="checkbox"
                onChange={(evt) => setSteamLaunchOnly(evt.currentTarget.checked)}
              />
              {t("Switch Steam to “update at launch only”")}
            </label>
            <p className="mx-small">
              {t(
                "Steam must be closed: mORTEX quits it in the bottle before changing its setting.",
              )}
            </p>
          </>
        )}
        <div className="mx-foot mx-even">
          <Button onClick={cancel}>{t("Cancel")}</Button>
          <Button
            disabled={files.length === 0}
            icon="undo"
            primary
            onClick={() => request.resolve({ restore: true, steamLaunchOnly })}
          >
            {t("Put {{version}} back", { version: kept.version })}
          </Button>
        </div>
      </div>
    </div>
  );
};

export const GameVersionLayer: FC = () => {
  const { api } = useMainContext();
  const [updated, setUpdated] = useState<IUpdatedRequest | undefined>(undefined);
  const [restore, setRestore] = useState<IRestoreRequest | undefined>(undefined);
  const gameId = useSelector(activeGameId);
  useKeepVersionAfterPlay();
  useEffect(
    () =>
      subscribeVersionGuard(api, (state) => {
        setUpdated(state.updated);
        setRestore(state.restore);
      }),
    [api],
  );
  // à l'ouverture de mORTEX et au changement de jeu, une fois la coque posée
  useEffect(() => {
    if (gameId === undefined) return undefined;
    const timer = setTimeout(() => void checkGameVersion(api, false), 4000);
    return () => clearTimeout(timer);
  }, [api, gameId]);
  return (
    <>
      {updated !== undefined && restore === undefined && <UpdatedSheet request={updated} />}
      {restore !== undefined && <RestoreSheet request={restore} />}
    </>
  );
};
