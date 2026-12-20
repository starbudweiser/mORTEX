import { describe, expect, it } from "vitest";

import {
  agentTile,
  describeChange,
  READ_ONLY_COMMANDS,
  requestApproval,
  subscribeApprovals,
} from "./agentApproval";

const t = (key: string, options?: Record<string, unknown>) =>
  key.replace(/\{\{(\w+)\}\}/g, (_m, name: string) =>
    JSON.stringify(options?.[name] ?? "").replace(/^"|"$/g, ""),
  );

describe("accord pour les agents", () => {
  it("met la demande en file et rend la réponse", async () => {
    let seen = 0;
    const stop = subscribeApprovals((queue) => {
      seen = queue.length;
      queue[0]?.resolve(true);
    });
    const answer = await requestApproval(
      "Claude Code",
      [{ command: "deploy", args: {} }],
      "parce que",
    );
    stop();
    expect(answer).toBe(true);
    expect(seen).toBe(0);
  });

  it("refuse quand l'utilisateur refuse", async () => {
    const stop = subscribeApprovals((queue) => queue[0]?.resolve(false));
    expect(await requestApproval("Codex", [{ command: "mod.remove", args: { mod: "X" } }])).toBe(
      false,
    );
    stop();
  });

  it("décrit chaque changement en clair", () => {
    expect(
      describeChange(t, { command: "plugin.enable", args: { plugin: "A.esp", enabled: false } })
        .label,
    ).toBe("Disable the plugin A.esp");
    expect(
      describeChange(t, { command: "plugin.move", args: { plugin: "A.esp", after: "B.esm" } })
        .label,
    ).toBe("Place A.esp after B.esm");
    expect(describeChange(t, { command: "inconnue", args: {} }).label).toBe("inconnue");
  });

  it("ne demande rien pour une lecture", () => {
    expect(READ_ONLY_COMMANDS.has("skse.check")).toBe(true);
    expect(READ_ONLY_COMMANDS.has("deploy")).toBe(false);
  });

  it("donne deux lettres par agent", () => {
    expect(agentTile("claude-code")).toBe("CC");
    expect(agentTile("Mon Agent")).toBe("MA");
  });
});
