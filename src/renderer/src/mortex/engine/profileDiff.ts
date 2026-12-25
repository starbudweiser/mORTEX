/** mORTEX : ce qu'un profil active que l'autre n'active pas. */
export interface IProfileDiff {
  onlyA: string[];
  onlyB: string[];
  both: number;
}

type ModState = Record<string, { enabled?: boolean }> | undefined;

export function diffProfiles(a: ModState, b: ModState, mods: Set<string>): IProfileDiff {
  const on = (s: ModState, id: string) => s?.[id]?.enabled === true;
  const onlyA: string[] = [];
  const onlyB: string[] = [];
  let both = 0;
  for (const id of mods) {
    if (on(a, id) && on(b, id)) both++;
    else if (on(a, id)) onlyA.push(id);
    else if (on(b, id)) onlyB.push(id);
  }
  return { onlyA, onlyB, both };
}

/** la comparaison en Markdown, à coller dans un message d'aide */
export function diffMarkdown(a: string, b: string, onlyA: string[], onlyB: string[]): string {
  const list = (title: string, names: string[]) => [
    `## ${title} (${names.length})`,
    "",
    ...names.map((n) => `- ${n}`),
    "",
  ];
  return [`# ${a} / ${b}`, "", ...list(a, onlyA), ...list(b, onlyB)].join("\n");
}
