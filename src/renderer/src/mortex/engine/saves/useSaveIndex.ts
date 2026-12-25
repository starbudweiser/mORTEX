/**
 * L'index de la partie pour l'interface : relu quand la page s'affiche, quand la liste des
 * sauvegardes change et après un déploiement (les scripts présents dans le jeu changent).
 */
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

import { useMainContext } from "@/contexts";
import type { IState } from "@/types/IState";
import { activeGameId } from "@/util/selectors";

import { type ISaveIndex, refreshSaveIndex, saveIndexNow, subscribeSaveIndex } from "./saveIndex";

export function useSaveIndex(active: boolean): ISaveIndex {
  const { api } = useMainContext();
  const [index, setIndex] = useState<ISaveIndex>(saveIndexNow);
  const saves = useSelector((state: IState) => (state.session as any).saves?.saves);
  const gameId = useSelector(activeGameId);
  const lastDeploy = useSelector(
    (state: IState) =>
      (state.persistent as unknown as { deployment?: { needToDeploy?: Record<string, boolean> } })
        .deployment?.needToDeploy?.[gameId ?? ""],
  );

  useEffect(() => subscribeSaveIndex(setIndex), []);

  useEffect(() => {
    if (!active) return;
    void refreshSaveIndex(api);
  }, [api, active, saves, gameId, lastDeploy]);

  return index;
}
