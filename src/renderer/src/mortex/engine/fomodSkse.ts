/**
 * Alerte pendant l'installation FOMOD (écrans « fomodskse » et « fomodnone » de la maquette) :
 * une fois les choix faits dans l'installateur, et avant toute copie, mORTEX lit chaque DLL SKSE
 * que l'installateur s'apprête à poser. Une DLL qui ne se chargera pas sur ce jeu arrête
 * l'installation le temps d'un choix ; si l'archive contient une version faite pour ce jeu,
 * mORTEX propose de la prendre à la place.
 */
import * as path from "path";

import type { IInstruction } from "@/extensions/mod_management/types/IInstallResult";

import { type ISksePlugin, type ISkseRuntime, judgeFor, readPe } from "./skse";

export type FomodSkseChoice = "swap" | "keep" | "skipDll" | "back" | "cancel";

export interface IFomodDllIssue {
  /** chemin de la DLL dans l'archive, tel que l'installateur l'a choisi */
  source: string;
  destination: string;
  plugin: ISksePlugin;
  /** même DLL ailleurs dans l'archive, faite pour ce jeu */
  alternative?: { source: string; plugin: ISksePlugin };
}

export interface IFomodSkseRequest {
  id: number;
  modName: string;
  game: string;
  skse?: string;
  issues: IFomodDllIssue[];
  /** quelques autres fichiers que l'installateur pose (pour « Le reste du mod ») */
  otherFiles: string[];
  otherCount: number;
  /** page Nexus Mods du mod, quand l'archive vient de Nexus */
  modPage?: string;
  resolve: (choice: FomodSkseChoice) => void;
}

const PLUGIN_DEST = /^skse[\\/]plugins[\\/][^\\/]+\.dll$/i;
const ADDRESS_LIBRARY = /^skse[\\/]plugins[\\/]version(lib)?-\d+-\d+-\d+-0\.bin$/i;

const norm = (p: string) => p.replace(/\\/g, "/");

/** Dossier de l'archive d'où vient une DLL, sans le « SKSE/Plugins » final. */
export function archiveFolder(source: string): string {
  const dir = norm(path.dirname(norm(source)));
  const trimmed = dir.replace(/\/?skse\/plugins$/i, "");
  return trimmed === "." ? "" : trimmed;
}

/** DLL SKSE posées par l'installateur, jugées ; ne garde que celles qui ne se chargeront pas. */
export async function inspectFomodDlls(
  tempPath: string,
  instructions: IInstruction[],
  fileList: string[],
  runtime: ISkseRuntime,
): Promise<IFomodDllIssue[]> {
  if (runtime.gameVersion === undefined) return [];
  const copies = instructions.filter(
    (i) => i.type === "copy" && i.source !== undefined && i.destination !== undefined,
  );
  // un mod qui apporte lui-même l'Address Library la rend présente
  const rt: ISkseRuntime = copies.some((i) => ADDRESS_LIBRARY.test(i.destination))
    ? { ...runtime, addressLibrary: true }
    : runtime;
  const judgeFile = async (source: string) =>
    judgeFor(
      path.basename(source),
      await readPe(path.join(tempPath, source)).catch(() => undefined),
      rt,
    );

  const issues: IFomodDllIssue[] = [];
  for (const instr of copies.filter((i) => PLUGIN_DEST.test(i.destination))) {
    const plugin = await judgeFile(instr.source);
    if (plugin.loads || plugin.helper === true) continue;
    const name = path.basename(norm(instr.source)).toLowerCase();
    let alternative: IFomodDllIssue["alternative"];
    for (const candidate of fileList) {
      if (norm(candidate) === norm(instr.source)) continue;
      if (path.basename(norm(candidate)).toLowerCase() !== name) continue;
      const other = await judgeFile(candidate);
      if (other.loads && other.helper !== true) {
        alternative = { source: candidate, plugin: other };
        break;
      }
    }
    issues.push({ source: instr.source, destination: instr.destination, plugin, alternative });
  }
  return issues;
}

/** Instructions après le choix : DLL remplacées par leur version pour ce jeu, ou retirées. */
export function applyFomodSkseChoice(
  instructions: IInstruction[],
  issues: IFomodDllIssue[],
  choice: FomodSkseChoice,
): IInstruction[] {
  if (choice === "swap") {
    return instructions.map((instr) => {
      const issue = issues.find(
        (i) => instr.type === "copy" && instr.source === i.source && i.alternative !== undefined,
      );
      return issue === undefined ? instr : { ...instr, source: issue.alternative.source };
    });
  }
  if (choice === "skipDll") {
    return instructions.filter(
      (instr) => !(instr.type === "copy" && issues.some((i) => i.source === instr.source)),
    );
  }
  return instructions;
}

/** Fichiers posés par l'installateur hors des DLL en cause, pour « Le reste du mod ». */
export function otherInstalledFiles(
  instructions: IInstruction[],
  issues: IFomodDllIssue[],
): string[] {
  return instructions
    .filter(
      (i) =>
        i.type === "copy" &&
        i.destination !== undefined &&
        !issues.some((issue) => issue.source === i.source),
    )
    .map((i) => path.basename(norm(i.destination)));
}

type Listener = (queue: IFomodSkseRequest[]) => void;

let queue: IFomodSkseRequest[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((l) => l(queue));

export function subscribeFomodSkse(listener: Listener): () => void {
  listeners.add(listener);
  listener(queue);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Montre l'alerte et attend le choix. Sans la nouvelle interface (personne pour l'afficher),
 * l'installation continue comme avant.
 */
export function requestFomodSkseChoice(
  request: Omit<IFomodSkseRequest, "id" | "resolve">,
): Promise<FomodSkseChoice> {
  if (listeners.size === 0) return Promise.resolve("keep");
  return new Promise((resolve) => {
    const id = nextId++;
    const finish = (choice: FomodSkseChoice) => {
      queue = queue.filter((r) => r.id !== id);
      notify();
      resolve(choice);
    };
    queue = [...queue, { ...request, id, resolve: finish }];
    notify();
  });
}

export const runtimeLabel = (rt: ISkseRuntime): string =>
  rt.gameVersion === undefined ? "?" : rt.gameVersion.slice(0, 3).join(".");

export const skseLabel = (rt: ISkseRuntime): string | undefined => rt.skse?.slice(0, 3).join(".");
