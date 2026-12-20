import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type * as AgentsModule from "./agents";

// un dossier personnel jetable : aucune vraie configuration d'agent n'est touchée
const home = mkdtempSync(path.join(os.tmpdir(), "mortex-agents-"));
const resources = path.join(home, "mORTEX.app", "Contents", "Resources");

describe("agents", () => {
  let agents: typeof AgentsModule;

  beforeAll(async () => {
    vi.spyOn(os, "homedir").mockReturnValue(home);
    mkdirSync(path.join(resources, "cli"), { recursive: true });
    writeFileSync(path.join(resources, "cli", "mortex"), "#!/bin/bash\n");
    Object.defineProperty(process, "resourcesPath", { value: resources, configurable: true });
    mkdirSync(path.join(home, ".cursor"), { recursive: true });
    writeFileSync(
      path.join(home, ".cursor", "mcp.json"),
      JSON.stringify({ mcpServers: { other: { command: "x" } } }),
    );
    mkdirSync(path.join(home, ".codex"), { recursive: true });
    writeFileSync(
      path.join(home, ".codex", "config.toml"),
      'model = "o3"\n\n[mcp_servers.other]\ncommand = "y"\n',
    );
    agents = await import("./agents.js");
  });

  afterAll(() => vi.restoreAllMocks());

  it("finds the agents present and none connected", async () => {
    const status = await agents.agentStatus();
    const cursor = status.find((a) => a.id === "cursor");
    expect(cursor).toMatchObject({ present: true, connected: false });
    expect(status.find((a) => a.id === "windsurf")?.present).toBe(false);
  });

  it("connects Cursor without touching its other servers, then removes it", async () => {
    await agents.connectAgent("cursor");
    const file = path.join(home, ".cursor", "mcp.json");
    const data = JSON.parse(readFileSync(file, "utf8"));
    expect(data.mcpServers.other).toEqual({ command: "x" });
    expect(data.mcpServers.mortex).toEqual({
      command: path.join(resources, "cli", "mortex"),
      args: ["mcp"],
    });
    expect((await agents.agentStatus()).find((a) => a.id === "cursor")?.connected).toBe(true);
    await agents.disconnectAgent("cursor");
    expect(JSON.parse(readFileSync(file, "utf8")).mcpServers).toEqual({ other: { command: "x" } });
  });

  it("adds and removes its own block in Codex's TOML, leaving the rest", async () => {
    const file = path.join(home, ".codex", "config.toml");
    await agents.connectAgent("codex");
    await agents.connectAgent("codex"); // une seule fois, même connecté deux fois
    const text = readFileSync(file, "utf8");
    expect(text.match(/\[mcp_servers\.mortex\]/g)).toHaveLength(1);
    expect(text).toContain('model = "o3"');
    expect(text).toContain("[mcp_servers.other]");
    await agents.disconnectAgent("codex");
    const after = readFileSync(file, "utf8");
    expect(after).not.toContain("mcp_servers.mortex");
    expect(after).toContain("[mcp_servers.other]");
  });

  it("writes VS Code's servers format", async () => {
    mkdirSync(path.join(home, "Library", "Application Support", "Code", "User"), {
      recursive: true,
    });
    await agents.connectAgent("vscode");
    const data = JSON.parse(
      readFileSync(
        path.join(home, "Library", "Application Support", "Code", "User", "mcp.json"),
        "utf8",
      ),
    );
    expect(data.servers.mortex).toMatchObject({ type: "stdio", args: ["mcp"] });
  });

  it("installs and removes the mortex command link", async () => {
    await agents.installCommand();
    expect((await agents.commandStatus()).installed).toBe(true);
    await agents.uninstallCommand();
    expect((await agents.commandStatus()).installed).toBe(false);
  });

  it("refuses to overwrite a configuration it cannot read", async () => {
    mkdirSync(path.join(home, ".codeium", "windsurf"), { recursive: true });
    const file = path.join(home, ".codeium", "windsurf", "mcp_config.json");
    writeFileSync(file, "{ not json");
    await expect(agents.connectAgent("windsurf")).rejects.toThrow(/untouched/);
    expect(readFileSync(file, "utf8")).toBe("{ not json");
  });
});
