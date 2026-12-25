import type { TFunction } from "i18next";
/**
 * Écrans « W1 » et « W2 » de la maquette des sauvegardes : la feuille « Désinstaller … ? »
 * quand la partie en cours dépend du mod, et la bulle « … désactivé » avec « Annuler ».
 */
import React, { type FC, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { useMainContext } from "@/contexts";

import {
  dismissToast,
  type IDisableToast,
  type IRemovalRequest,
  subscribeSaveGuard,
} from "../engine/saves/saveGuard";
import type { IModUsage } from "../engine/saves/saveIndex";
import { count, dayTime } from "../ui/format";
import { I } from "../ui/icons";
import { Button } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";

type TFn = TFunction;

/** « Sigrid · 7 sauvegardes · dernière aujourd'hui, 21:14 », puis ce que la partie lui doit. */
export const UsageBox: FC<{ usage: IModUsage; t: TFn }> = ({ usage, t }) => (
  <div className="mx-uses">
    <div>
      <b>{usage.character}</b>
      <span>
        {t("{{count}} savegames · last {{when}}", {
          count: usage.saves,
          n: count(usage.saves),
          when: dayTime(usage.last, t),
        })}
      </span>
    </div>
    <div className="mx-small">
      {usage.plugins.length > 0
        ? t("Its plugin {{plugin}} is in these savegames.", { plugin: usage.plugins[0] })
        : t("{{count}} instances of its scripts are in the latest one.", {
            count: usage.instances,
            n: count(usage.instances),
          })}
    </div>
  </div>
);

const RemovalSheet: FC<{ request: IRemovalRequest }> = ({ request }) => {
  const { t } = useTranslation();
  const [keepArchive, setKeepArchive] = useState(true);
  const cancel = () => request.resolve({ remove: false });
  const title = t("Uninstall {{mod}}?", { mod: request.modName });
  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={cancel} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome onClose={cancel} />
        <h3>{title}</h3>
        <div className="mx-note mx-warn">
          <I name="warn" />
          <div>
            {t(
              "Your current game depends on it. Without this mod, its savegames lose what it adds and may crash when loading.",
            )}
          </div>
        </div>
        {request.used.map(({ label, usage }) => (
          <React.Fragment key={label}>
            {request.used.length > 1 && <div className="mx-ist">{label}</div>}
            <UsageBox t={t} usage={usage} />
          </React.Fragment>
        ))}
        {request.others > 0 && (
          <p className="mx-small">
            {t("{{count}} other mods of this removal are not used by the game.", {
              count: request.others,
              n: count(request.others),
            })}
          </p>
        )}
        <div className="mx-note mx-ok">
          <I name="clock" />
          <div>
            {t("A Time Machine point is taken first: you can put everything back in one click.")}
          </div>
        </div>
        <label className="mx-chkrow">
          <input
            checked={keepArchive}
            type="checkbox"
            onChange={(evt) => setKeepArchive(evt.currentTarget.checked)}
          />
          {t("Keep the archive in the downloads")}
        </label>
        <div className="mx-foot mx-even">
          <Button primary onClick={cancel}>
            {t("Cancel")}
          </Button>
          <Button danger onClick={() => request.resolve({ remove: true, keepArchive })}>
            {t("Uninstall anyway")}
          </Button>
        </div>
      </div>
    </div>
  );
};

const DisableToast: FC<{ toast: IDisableToast }> = ({ toast }) => {
  const { t } = useTranslation();
  return (
    <div className="mx-toast mx-flo mx-own" role="status">
      <I name="warn" />
      <div>
        <b>{t("{{mod}} disabled", { mod: toast.label })}</b>
        <span className="mx-small">
          {t(
            "{{character}} depends on it: load one of their savegames without it and what it adds is gone.",
            { character: toast.character },
          )}
        </span>
      </div>
      <Button className="mx-sm" icon="undo" onClick={toast.undo}>
        {t("Undo")}
      </Button>
      <button
        aria-label={t("Close")}
        className="mx-ibtn"
        type="button"
        onClick={() => dismissToast(toast.id)}
      >
        <I name="x" />
      </button>
    </div>
  );
};

export const SaveGuardLayer: FC = () => {
  const { api } = useMainContext();
  const [removal, setRemoval] = useState<IRemovalRequest[]>([]);
  const [toast, setToast] = useState<IDisableToast | undefined>(undefined);
  useEffect(
    () =>
      subscribeSaveGuard(api, (state) => {
        setRemoval(state.removal);
        setToast(state.toast);
      }),
    [api],
  );
  return (
    <>
      {removal[0] !== undefined && <RemovalSheet request={removal[0]} />}
      {toast !== undefined && <DisableToast toast={toast} />}
    </>
  );
};
