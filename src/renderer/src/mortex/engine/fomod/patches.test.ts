import { describe, expect, it } from "vitest";

import { addChoices, findPatches, missingChoices } from "./patches";

const option = (name: string, plugin: string) => `
  <plugin name="${name}">
    <files><file source="${name}.esp"/></files>
    <typeDescriptor><dependencyType><defaultType name="Optional"/><patterns><pattern>
      <dependencies><fileDependency file="${plugin}" state="Active"/></dependencies>
      <type name="Recommended"/>
    </pattern></patterns></dependencyType></typeDescriptor>
  </plugin>`;

const xml = `<config><installSteps><installStep name="Patches"><optionalFileGroups>
  <group name="Add-ons" type="SelectAny"><plugins>
    ${option("Fish", "fish.esm")}${option("Goblins", "gob.esl")}${option("Absent", "no.esp")}
  </plugins></group>
  <group name="Color" type="SelectExactlyOne"><plugins>${option("Red", "fish.esm")}</plugins></group>
</optionalFileGroups></installStep></installSteps></config>`;

const world = {
  isActive: (f: string) => ["fish.esm", "gob.esl"].includes(f),
  isPresent: (f: string) => ["fish.esm", "gob.esl"].includes(f),
};
const chosen = [
  { name: "Patches", groups: [{ name: "Add-ons", choices: [{ name: "Fish", idx: 0 }] }] },
];

describe("FOMOD patches", () => {
  it("proposes only unchecked recommended options that can be added", async () => {
    const found = await findPatches(xml, chosen, world);
    expect(found).toEqual([
      { step: "Patches", group: "Add-ons", name: "Goblins", idx: 1, plugins: ["gob.esl"] },
    ]);
  });

  it("adds them to the recorded choices without changing the others", async () => {
    const next = addChoices(chosen, await findPatches(xml, chosen, world));
    expect(next[0].groups[0].choices.map((c) => c.name)).toEqual(["Fish", "Goblins"]);
    expect(chosen[0].groups[0].choices).toHaveLength(1);
  });

  it("tells which requested options the reinstall did not record", async () => {
    const wanted = await findPatches(xml, chosen, world);
    expect(missingChoices(chosen, wanted)).toEqual(wanted);
    expect(missingChoices(addChoices(chosen, wanted), wanted)).toEqual([]);
  });
});
