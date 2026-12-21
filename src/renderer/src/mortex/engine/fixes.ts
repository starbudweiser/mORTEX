/**
 * Les correctifs proposés par l'assistant « Résoudre les conflits », sans React : la feuille
 * de la page Plugins les affiche, la CLI et le serveur MCP les appliquent (engine/automation.ts).
 * Un correctif = un problème (maître manquant, incompatibilité LOOT, erreur LOOT, nettoyage
 * conseillé), des choix, et pour chaque choix de quoi l'appliquer et le défaire.
 */
import type { IModProvider } from "./useModProvider";
import type { IPluginRow } from "./usePlugins";

export type Undo = () => void | Promise<void>;
export type FixPill = "conf" | "warn";
export type FixKind = "master" | "incompatible" | "error" | "clean";
type Translate = (key: string, options?: Record<string, unknown>) => string;

export interface IChoice {
  key: string;
  label: string;
  /** rend de quoi défaire ce qui a été fait ; absent pour « laisser tel quel » */
  run?: () => Promise<Undo | undefined>;
  /** le choix active un mod : il faudra redéployer */
  changesMods?: boolean;
}

export interface IFix {
  /** identifiant stable tant que le problème existe */
  id: string;
  kind: FixKind;
  plugin: string;
  pill: { kind: FixPill; label: string; warn: boolean };
  text: string;
  fromLoot: boolean;
  choices: IChoice[];
  initial: string;
}

export interface IResolveActions {
  setEnabled: (row: IPluginRow, on: boolean) => void;
  clean?: (row: IPluginRow) => Promise<Undo | undefined>;
  findProvider: (fileName: string) => Promise<IModProvider | undefined>;
  setModEnabled: (modId: string, enabled: boolean) => void;
  deploy: () => void;
}

/** Les maîtres absents de la liste des plugins, dont il faut chercher le mod fournisseur. */
export function mastersToLookUp(rows: IPluginRow[], allRows: IPluginRow[]): string[] {
  const known = new Set(allRows.map((r) => r.id));
  const wanted = new Set<string>();
  for (const row of rows)
    for (const m of row.missingMasters) if (!known.has(m.toLowerCase())) wanted.add(m);
  return [...wanted];
}

export function buildFixes(
  rows: IPluginRow[],
  allRows: IPluginRow[],
  providers: Record<string, IModProvider | null>,
  actions: IResolveActions,
  t: Translate,
): IFix[] {
  const byId = new Map(allRows.map((r) => [r.id, r]));
  const disable =
    (row: IPluginRow): IChoice["run"] =>
    async () => {
      actions.setEnabled(row, false);
      return () => actions.setEnabled({ ...row, ghost: false }, true);
    };
  const leave: IChoice = { key: "leave", label: t("Leave as is") };
  /** un plugin désactivé qu'on peut réactiver sans créer de nouveau master manquant : tous ses
      masters, et les leurs, sont installés (sinon le réactiver ne fait que déplacer le problème) */
  const standsAlone = (start: IPluginRow): boolean => {
    const seen = new Set<string>();
    const walk = (row: IPluginRow): boolean => {
      if (seen.has(row.id)) return true;
      seen.add(row.id);
      return (row.masters ?? []).every((name) => {
        const dep = byId.get(name.toLowerCase());
        return dep !== undefined && walk(dep);
      });
    };
    return walk(start);
  };

  const out: IFix[] = [];
  const seenPairs = new Set<string>();
  for (const row of rows) {
    for (const master of row.missingMasters) {
      const masterRow = byId.get(master.toLowerCase());
      const provider = providers[master];
      const disableIt = { key: "disable", label: t("Disable the plugin"), run: disable(row) };
      if (masterRow !== undefined && !standsAlone(masterRow)) {
        out.push({
          id: `master:${row.id}:${master.toLowerCase()}`,
          kind: "master",
          plugin: row.name,
          pill: { kind: "conf", label: t("Missing master file"), warn: true },
          text: t(
            "It needs “{{master}}”, which is disabled and itself needs a file that is not installed. Without it, the game crashes on load.",
            { master },
          ),
          fromLoot: false,
          choices: [disableIt, leave],
          initial: "disable",
        });
      } else if (masterRow !== undefined) {
        out.push({
          id: `master:${row.id}:${master.toLowerCase()}`,
          kind: "master",
          plugin: row.name,
          pill: { kind: "conf", label: t("Missing master file"), warn: true },
          text: t(
            "It needs “{{master}}”, installed but disabled. Without it, the game crashes on load.",
            { master },
          ),
          fromLoot: false,
          choices: [
            {
              key: "enable",
              label: t("Enable {{name}}", { name: masterRow.name }),
              run: async () => {
                actions.setEnabled(masterRow, true);
                return () => actions.setEnabled({ ...masterRow, ghost: false }, false);
              },
            },
            disableIt,
          ],
          initial: "enable",
        });
      } else if (provider) {
        out.push({
          id: `master:${row.id}:${master.toLowerCase()}`,
          kind: "master",
          plugin: row.name,
          pill: { kind: "conf", label: t("Missing master file"), warn: true },
          text: t(
            "It needs “{{master}}”, which the disabled mod “{{mod}}” provides. Without it, the game crashes on load.",
            {
              master,
              mod: provider.label,
            },
          ),
          fromLoot: false,
          choices: [
            {
              key: "mod",
              label: t("Enable the mod {{name}}", { name: provider.label }),
              run: async () => {
                actions.setModEnabled(provider.modId, true);
                return () => actions.setModEnabled(provider.modId, false);
              },
            },
            disableIt,
          ],
          initial: "mod",
        });
      } else {
        out.push({
          id: `master:${row.id}:${master.toLowerCase()}`,
          kind: "master",
          plugin: row.name,
          pill: { kind: "conf", label: t("Missing master file"), warn: true },
          text: t(
            "It needs “{{master}}”, which is not installed. Without it, the game crashes on load.",
            { master },
          ),
          fromLoot: false,
          choices: [disableIt, leave],
          initial: "disable",
        });
      }
    }
    for (const other of row.incompatible) {
      const otherRow = byId.get(other.name.toLowerCase());
      const pair = [row.id, other.name.toLowerCase()].sort().join("|");
      if (seenPairs.has(pair)) continue;
      seenPairs.add(pair);
      const choicesList: IChoice[] = [
        { key: "self", label: t("Disable {{name}}", { name: row.name }), run: disable(row) },
      ];
      if (otherRow !== undefined && !otherRow.native) {
        choicesList.push({
          key: "other",
          label: t("Disable {{name}}", { name: otherRow.name }),
          run: disable(otherRow),
        });
      }
      choicesList.push({ key: "leave", label: t("Keep both") });
      out.push({
        id: `incompatible:${pair}`,
        kind: "incompatible",
        plugin: row.name,
        pill: { kind: "conf", label: t("Conflict"), warn: true },
        text: t("LOOT: incompatible with “{{other}}”, also enabled. Keep only one.", {
          other: other.label,
        }),
        fromLoot: true,
        choices: choicesList,
        initial: "self",
      });
    }
    row.messages
      .filter((msg) => msg.type === 2)
      .forEach((msg, idx) => {
        out.push({
          id: `error:${row.id}:${idx}`,
          kind: "error",
          plugin: row.name,
          pill: { kind: "conf", label: t("LOOT error"), warn: true },
          text: msg.text,
          fromLoot: true,
          choices: row.native
            ? [leave]
            : [{ key: "disable", label: t("Disable the plugin"), run: disable(row) }, leave],
          initial: "leave",
        });
      });
    if (row.dirty && actions.clean !== undefined) {
      const clean = actions.clean;
      out.push({
        id: `clean:${row.id}`,
        kind: "clean",
        plugin: row.name,
        pill: { kind: "warn", label: t("Cleaning advised"), warn: false },
        text:
          row.dirtyInfo !== undefined
            ? t(
                "{{itm}} records identical to the master, {{udr}} deleted references. The original is backed up.",
                {
                  itm: row.dirtyInfo.itm,
                  udr: row.dirtyInfo.udr,
                },
              )
            : t("LOOT advises cleaning it. The original is backed up."),
        fromLoot: true,
        choices: [{ key: "clean", label: t("Clean it"), run: () => clean(row) }, leave],
        initial: "clean",
      });
    }
  }
  return out;
}
