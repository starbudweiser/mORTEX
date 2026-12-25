import path from "node:path";

/**
 * Co-sauvegardes SKSE restées seules (écran « K » de la maquette des sauvegardes) : des `.skse`
 * dont le `.ess` du même nom n'existe plus. Le jeu efface ses sauvegardes automatiques mais pas
 * ces fichiers. Ils partent à la Corbeille du Mac, où on peut les reprendre.
 */
import { shell } from "electron";
import React, { type FC, useState } from "react";
import { useTranslation } from "react-i18next";

import { useMainContext } from "@/contexts";

import type { ILoneCosave } from "../engine/saves/saveIndex";
import { count, size } from "../ui/format";
import { I } from "../ui/icons";
import { Button } from "../ui/kit";
import { SheetChrome } from "../ui/SheetChrome";

export const LoneCosavesSheet: FC<{
  cosaves: ILoneCosave[];
  onClose: () => void;
  onDone: () => void;
}> = ({ cosaves, onClose, onDone }) => {
  const { t } = useTranslation();
  const { api } = useMainContext();
  const [busy, setBusy] = useState(false);
  const total = cosaves.reduce((sum, c) => sum + c.size, 0);
  const title = t("{{count}} SKSE co-saves without a savegame", {
    count: cosaves.length,
    n: count(cosaves.length),
  });

  const trash = async () => {
    setBusy(true);
    const failed: string[] = [];
    for (const c of cosaves) {
      await shell.trashItem(c.file).catch(() => failed.push(path.basename(c.file)));
    }
    setBusy(false);
    if (failed.length > 0) {
      api.showErrorNotification(
        t("Some co-saves could not be moved to the Trash"),
        failed.join("\n"),
        {
          allowReport: false,
        },
      );
    } else {
      api.sendNotification({
        type: "success",
        message: t("{{size}} moved to the Trash", { size: size(total) }),
        displayMS: 3000,
      });
    }
    onDone();
  };

  return (
    <div className="mx-own mx-layer">
      <div className="mx-scrim" onClick={busy ? undefined : onClose} />
      <div aria-label={title} className="mx-sheet mx-flo" role="dialog">
        <SheetChrome disabled={busy} onClose={onClose} />
        <h3>{title}</h3>
        <div className="mx-help">
          {t(
            "The game deletes its autosaves but not the .skse files that go with them. These ones are of no use any more.",
          )}
        </div>
        <div className="mx-scr mx-files">
          {cosaves.map((c) => (
            <div key={c.file}>
              <span title={c.file}>{path.basename(c.file)}</span>
              <b>{size(c.size)}</b>
            </div>
          ))}
        </div>
        <div className="mx-note mx-ok">
          <I name="undo" />
          <div>{t("They go to the Mac's Trash: you can take them back from there.")}</div>
        </div>
        <div className="mx-foot mx-even">
          <Button disabled={busy} onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button disabled={busy} primary onClick={() => void trash()}>
            {t("Move {{size}} to the Trash", { size: size(total) })}
          </Button>
        </div>
      </div>
    </div>
  );
};
