/** Bouteille CrossOver du jeu actif et clones APFS : lus sur disque, partagés par l'Accueil et la coque. */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

import { discoveryByGame } from "@/extensions/gamemode_management/selectors";
import { installPathForGame } from "@/extensions/mod_management/selectors";
import type { IState } from "@/types/IState";
import { checkBottleHealth, type IHealthCheck } from "@/util/macos/bottleHealth";
import { bottleForPath } from "@/util/macos/bottles";
import { LEDGER_NAME } from "@/util/macos/dedupe";
import { activeGameId } from "@/util/selectors";

export interface IBottleState {
  name: string;
  checks: IHealthCheck[];
  /** aucune vérification en erreur */
  ready: boolean;
  /** valeur d'une vérification (« runtime », « engine »…) */
  value: (id: IHealthCheck["id"]) => string | undefined;
}

/** Dossier du jeu actif. */
export function useGamePath(): string | undefined {
  const gameId = useSelector(activeGameId);
  return useSelector((state: IState) =>
    gameId === undefined ? undefined : discoveryByGame(state, gameId)?.path,
  );
}

let health: { path: string; at: number; checks: ReturnType<typeof checkBottleHealth> } | undefined;

/** la barre latérale et l'Accueil la demandent en même temps : une seule lecture */
function sharedHealth(bottle: Parameters<typeof checkBottleHealth>[0], gamePath: string) {
  if (health?.path !== gamePath || Date.now() - health.at > 5000) {
    health = { path: gamePath, at: Date.now(), checks: checkBottleHealth(bottle, gamePath) };
  }
  return health.checks;
}

/** État de la bouteille qui contient le jeu actif (undefined hors bouteille ou en cours de lecture). */
export function useBottle(): IBottleState | undefined {
  const gamePath = useGamePath();
  const [bottle, setBottle] = useState<IBottleState | undefined>();
  useEffect(() => {
    setBottle(undefined);
    const found = gamePath === undefined ? undefined : bottleForPath(gamePath);
    if (found === undefined || gamePath === undefined) {
      return undefined;
    }
    let live = true;
    void sharedHealth(found, gamePath)
      .then((checks) => {
        if (live) {
          setBottle({
            name: found.name,
            checks,
            ready: checks.every((check) => check.status !== "error"),
            value: (id) => checks.find((check) => check.id === id)?.value,
          });
        }
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [gamePath]);
  return bottle;
}

/** Fichiers clonés par le dédoublonnage (registre du dossier de préparation) et place gagnée. */
export function useCloneStats(): { count: number; bytes: number } | undefined {
  const gameId = useSelector(activeGameId);
  const stagingPath = useSelector((state: IState) =>
    gameId === undefined ? undefined : installPathForGame(state, gameId),
  );
  const [clones, setClones] = useState<{ count: number; bytes: number } | undefined>();
  useEffect(() => {
    setClones(undefined);
    if (stagingPath === undefined) {
      return undefined;
    }
    let live = true;
    void readFile(path.join(stagingPath, LEDGER_NAME), "utf8")
      .then((raw) => {
        const ledger = JSON.parse(raw) as Record<string, [number, ...unknown[]]>;
        const sizes = Object.values(ledger).map((entry) => entry[0] ?? 0);
        if (live) {
          setClones({ count: sizes.length, bytes: sizes.reduce((a, b) => a + b, 0) });
        }
      })
      .catch(() => {
        if (live) {
          setClones({ count: 0, bytes: 0 });
        }
      });
    return () => {
      live = false;
    };
  }, [stagingPath]);
  return clones;
}
