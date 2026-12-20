/**
 * mORTEX (macOS) : recherche des doublons du dossier de préparation et remplacement par des clones
 * APFS (util/macos/dedupe). Partagé entre la carte de santé de Vortex (DuplicatesRow) et l'Accueil
 * de la nouvelle interface. Les mods sont retirés du jeu le temps de l'opération puis redéployés :
 * les liens de Data suivent ainsi les nouveaux fichiers.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import type { IExtensionApi } from "@/types/IExtensionContext";
import type { IState } from "@/types/IState";
import { cloneDuplicates, findDuplicates, type IDuplicates } from "@/util/macos/dedupe";
import { formatNumber } from "@/util/macos/macFormat";

import { installPathForGame } from "../mod_management/selectors";
import { activeGameId } from "../profile_management/selectors";

const GB = 1024 ** 3;
const MB = 1024 ** 2;

export function formatSize(bytes: number, t: (key: string, options?: object) => string): string {
  // séparateur décimal et de milliers de la langue (« 1,5 Go » / « 1.5 GB », « 1 284 »)
  return bytes >= GB
    ? t("{{size}} GB", {
        size: formatNumber(bytes / GB, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      })
    : t("{{size}} MB", { size: formatNumber(Math.max(1, Math.round(bytes / MB))) });
}

type Callback = (err: Error | null) => void;
const asPromise = (start: (callback: Callback) => void) =>
  new Promise<void>((resolve, reject) => start((err) => (err ? reject(err) : resolve())));

export interface IDuplicatesState {
  /** Dossier de préparation du jeu actif (absent : rien à analyser). */
  staging: string | undefined;
  /** Résultat de la dernière analyse (absent : pas encore analysé). */
  found: IDuplicates | undefined;
  busy: boolean;
  /** Il y a de la place à récupérer. */
  recoverable: boolean;
  analyze: () => void;
  reclaim: () => void;
}

export function useDuplicates(api: IExtensionApi): IDuplicatesState {
  const { t } = useTranslation(["common"]);
  const staging = useSelector((state: IState) => installPathForGame(state, activeGameId(state)));
  const [found, setFound] = useState<IDuplicates | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const analyze = () => {
    if (staging === undefined) return;
    setBusy(true);
    findDuplicates(staging)
      .then(setFound)
      .catch((err) => api.showErrorNotification?.("Failed to look for duplicates", err))
      .finally(() => setBusy(false));
  };

  const reclaim = () => {
    if (found === undefined) return;
    api
      .showDialog?.(
        "question",
        "Turn duplicates into clones?",
        {
          text: t(
            "{{count, number}} identical files become APFS clones of a single copy: same content, stored once. Your mods are removed from the game during the operation, then deployed again.",
            { count: found.files },
          ),
        },
        [{ label: "Cancel" }, { label: "Reclaim" }],
      )
      .then(async (result) => {
        if (result.action !== "Reclaim") return;
        setBusy(true);
        try {
          await asPromise((callback) => api.events.emit("purge-mods", false, callback));
          const saved = await cloneDuplicates(found.groups, staging);
          await asPromise((callback) =>
            api.events.emit("deploy-mods", callback, undefined, undefined, { manual: true }),
          );
          api.sendNotification?.({
            type: "success",
            message: "Reclaimed {{size}} with APFS clones",
            replace: { size: formatSize(saved, t) },
            displayMS: 6000,
          });
          setFound({ groups: [], savings: 0, files: 0 });
        } catch (err) {
          api.showErrorNotification?.("Failed to turn duplicates into clones", err);
        } finally {
          setBusy(false);
        }
      });
  };

  return {
    staging,
    found,
    busy,
    recoverable: found !== undefined && found.savings > 0,
    analyze,
    reclaim,
  };
}
