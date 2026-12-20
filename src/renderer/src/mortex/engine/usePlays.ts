/**
 * Dernière partie par profil. Vortex ne la garde pas : la coque mORTEX note l'heure à laquelle
 * le jeu (ou son lanceur SKSE) démarre, pour le profil actif à ce moment-là. Le relevé vit dans
 * le stockage local de la fenêtre, hors de l'état du moteur.
 */
import path from "node:path";

import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";

import { getGame } from "@/extensions/gamemode_management/util/getGame";
import type { IState } from "@/types/IState";
import { activeGameId, activeProfile } from "@/util/selectors";

const KEY = "mortex.lastPlayed";
const EVENT = "mortex-plays-changed";

export function readPlays(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw === null ? {} : (JSON.parse(raw) as Record<string, number>);
  } catch {
    return {};
  }
}

function gameExecutable(gameId: string): string | undefined {
  try {
    const exe = getGame(gameId)?.executable?.();
    return exe === undefined ? undefined : path.basename(exe).toLowerCase();
  } catch {
    return undefined;
  }
}

/** À poser une fois dans la coque : note chaque démarrage du jeu. */
export function useRecordPlays(): void {
  const running = useSelector((state: IState) => state.session.base.toolsRunning);
  const gameId = useSelector(activeGameId);
  const profile = useSelector(activeProfile);
  const seen = useRef(new Set<string>());

  useEffect(() => {
    if (profile === undefined || running === undefined) return;
    const exe = gameExecutable(gameId);
    let changed = false;
    const plays = readPlays();
    for (const [exeId, tool] of Object.entries(running)) {
      const key = `${exeId}|${tool.started}`;
      if (seen.current.has(key)) continue;
      seen.current.add(key);
      const name = path.basename(exeId).toLowerCase();
      if (name === exe || /^skse\d*_loader/.test(name)) {
        plays[profile.id] = tool.started;
        changed = true;
      }
    }
    if (changed) {
      window.localStorage.setItem(KEY, JSON.stringify(plays));
      window.dispatchEvent(new Event(EVENT));
    }
  }, [running, gameId, profile]);
}

/** Les dernières parties connues, à jour quand une partie démarre. */
export function usePlays(): Record<string, number> {
  const [plays, setPlays] = useState(readPlays);
  useEffect(() => {
    const update = () => setPlays(readPlays());
    window.addEventListener(EVENT, update);
    return () => window.removeEventListener(EVENT, update);
  }, []);
  return plays;
}
