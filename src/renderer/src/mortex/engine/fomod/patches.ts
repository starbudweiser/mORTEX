/**
 * mORTEX : patchs FOMOD devenus utiles. D'après le ModuleConfig.xml d'un mod et les choix faits
 * à l'installation : les options restées décochées que l'installateur recommande aujourd'hui,
 * parce qu'un plugin actif les demande. Seuls les groupes où l'on peut cocher une option de plus
 * sans en retirer une autre sont regardés.
 */
import { parseStringPromise } from "xml2js";

export interface IChoiceStep {
  name: string;
  groups: Array<{ name: string; choices: Array<{ name: string; idx: number }> }>;
}

export interface IPatchOption {
  step: string;
  group: string;
  name: string;
  idx: number;
  /** plugins actifs qui la rendent utile */
  plugins: string[];
}

export interface IFileWorld {
  /** plugin chargé par le jeu */
  isActive: (file: string) => boolean;
  /** fichier présent dans Data */
  isPresent: (file: string) => boolean;
}

const BASE_GAME = /^(skyrim|update|dawnguard|hearthfires|dragonborn)\.esm$/i;
const ADDABLE = new Set(["SelectAny", "SelectAtLeastOne"]);
const WANTED = new Set(["Recommended", "Required"]);

const attr = (node: any, key: string): string => node?.$?.[key] ?? "";
const list = (node: any): any[] => node ?? [];
const normPath = (p: string) => p.replace(/\\/g, "/").toLowerCase();

function holds(node: any, flags: Map<string, string>, world: IFileWorld): boolean {
  const results: boolean[] = [];
  for (const d of list(node?.fileDependency)) {
    const file = normPath(attr(d, "file"));
    const state = attr(d, "state");
    const active = world.isActive(file);
    const present = world.isPresent(file);
    results.push(
      state === "Active" ? active : state === "Inactive" ? present && !active : !present && !active,
    );
  }
  for (const d of list(node?.flagDependency)) {
    results.push((flags.get(attr(d, "flag")) ?? "") === attr(d, "value"));
  }
  for (const d of list(node?.dependencies)) results.push(holds(d, flags, world));
  // versions du jeu ou de l'installateur : supposées remplies, l'installateur les revérifie
  return attr(node, "operator") === "Or"
    ? results.length === 0 || results.some(Boolean)
    : results.every(Boolean);
}

/** fichiers « Active » réellement chargés que cette condition nomme */
function triggers(node: any, world: IFileWorld): string[] {
  const own = list(node?.fileDependency)
    .filter((d) => attr(d, "state") === "Active")
    .map((d) => attr(d, "file"))
    .filter((f) => world.isActive(normPath(f)) && !BASE_GAME.test(f));
  return own.concat(...list(node?.dependencies).map((d) => triggers(d, world)));
}

interface IOptionNode {
  step: any;
  group: any;
  plugin: any;
  idx: number;
}

function optionNodes(config: any): IOptionNode[] {
  const out: IOptionNode[] = [];
  for (const step of list(config?.installSteps?.[0]?.installStep)) {
    for (const group of list(step.optionalFileGroups?.[0]?.group)) {
      list(group.plugins?.[0]?.plugin).forEach((plugin, idx) =>
        out.push({ step, group, plugin, idx }),
      );
    }
  }
  return out;
}

export async function findPatches(
  xml: string,
  chosen: IChoiceStep[],
  world: IFileWorld,
): Promise<IPatchOption[]> {
  const config = (await parseStringPromise(xml))?.config;
  const key = (step: string, group: string, name: string) => JSON.stringify([step, group, name]);
  const picked = new Set(
    chosen.flatMap((s) =>
      s.groups.flatMap((g) => g.choices.map((c) => key(s.name, g.name, c.name))),
    ),
  );
  const nodes = optionNodes(config);
  const id = (o: IOptionNode) =>
    key(attr(o.step, "name"), attr(o.group, "name"), attr(o.plugin, "name"));

  // drapeaux posés par les options cochées
  const flags = new Map<string, string>();
  for (const o of nodes.filter((n) => picked.has(id(n)))) {
    for (const f of list(o.plugin.conditionFlags?.[0]?.flag)) flags.set(attr(f, "name"), f._ ?? "");
  }

  const out: IPatchOption[] = [];
  for (const o of nodes) {
    if (picked.has(id(o)) || !ADDABLE.has(attr(o.group, "type"))) continue;
    const visible = o.step.visible?.[0];
    if (visible !== undefined && !holds(visible, flags, world)) continue;
    const files = o.plugin.files?.[0];
    if (files?.file === undefined && files?.folder === undefined) continue;
    // la première condition remplie donne le type de l'option
    const pattern = list(
      o.plugin.typeDescriptor?.[0]?.dependencyType?.[0]?.patterns?.[0]?.pattern,
    ).find((p) => holds(p.dependencies?.[0], flags, world));
    if (pattern === undefined || !WANTED.has(attr(pattern.type?.[0], "name"))) continue;
    const plugins = [...new Set(triggers(pattern.dependencies?.[0], world))];
    if (plugins.length === 0) continue;
    out.push({
      step: attr(o.step, "name"),
      group: attr(o.group, "name"),
      name: attr(o.plugin, "name"),
      idx: o.idx,
      plugins,
    });
  }
  return out;
}

/** les choix d'origine, plus les options ajoutées */
export function addChoices(chosen: IChoiceStep[], extra: IPatchOption[]): IChoiceStep[] {
  const out: IChoiceStep[] = chosen.map((s) => ({
    name: s.name,
    groups: s.groups.map((g) => ({ name: g.name, choices: [...g.choices] })),
  }));
  for (const o of extra) {
    let step = out.find((s) => s.name === o.step);
    if (step === undefined) out.push((step = { name: o.step, groups: [] }));
    let group = step.groups.find((g) => g.name === o.group);
    if (group === undefined) step.groups.push((group = { name: o.group, choices: [] }));
    group.choices.push({ name: o.name, idx: o.idx });
  }
  return out;
}

/** les options demandées qui ne figurent pas dans les choix enregistrés */
export function missingChoices(recorded: IChoiceStep[], wanted: IPatchOption[]): IPatchOption[] {
  return wanted.filter(
    (o) =>
      !recorded.some(
        (s) =>
          s.name === o.step &&
          s.groups.some((g) => g.name === o.group && g.choices.some((c) => c.name === o.name)),
      ),
  );
}
