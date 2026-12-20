/**
 * Connexion des agents IA à mORTEX, sans clé d'API : chaque agent reçoit, dans son propre
 * fichier de configuration, le serveur MCP intégré à l'appli (`…/Resources/cli/mortex mcp`),
 * qui tourne sur ce Mac et lit seul le jeton local de mORTEX. Retirer l'entrée la défait.
 * Aussi : la commande `mortex` dans le Terminal (lien dans ~/.local/bin).
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { lstat, mkdir, readFile, readlink, symlink, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const HOME = os.homedir();
const SERVER = "mortex";

export type AgentId = "claude-code" | "claude-desktop" | "cursor" | "codex" | "vscode" | "windsurf";

interface IAgentDef {
  id: AgentId;
  name: string;
  /** fichier de configuration MCP de l'agent */
  file: string;
  /** l'agent est présent sur ce Mac */
  present: () => boolean;
  format: "json-mcpServers" | "json-servers" | "toml";
}

const APP_SUPPORT = path.join(HOME, "Library", "Application Support");

const AGENTS: IAgentDef[] = [
  {
    id: "claude-code",
    name: "Claude Code",
    file: path.join(HOME, ".claude.json"),
    present: () =>
      existsSync(path.join(HOME, ".claude.json")) || existsSync(path.join(HOME, ".claude")),
    format: "json-mcpServers",
  },
  {
    id: "claude-desktop",
    name: "Claude Desktop",
    file: path.join(APP_SUPPORT, "Claude", "claude_desktop_config.json"),
    present: () => existsSync(path.join(APP_SUPPORT, "Claude")),
    format: "json-mcpServers",
  },
  {
    id: "cursor",
    name: "Cursor",
    file: path.join(HOME, ".cursor", "mcp.json"),
    present: () => existsSync(path.join(HOME, ".cursor")),
    format: "json-mcpServers",
  },
  {
    id: "codex",
    name: "Codex",
    file: path.join(HOME, ".codex", "config.toml"),
    present: () => existsSync(path.join(HOME, ".codex")),
    format: "toml",
  },
  {
    id: "vscode",
    name: "VS Code",
    file: path.join(APP_SUPPORT, "Code", "User", "mcp.json"),
    present: () => existsSync(path.join(APP_SUPPORT, "Code", "User")),
    format: "json-servers",
  },
  {
    id: "windsurf",
    name: "Windsurf",
    file: path.join(HOME, ".codeium", "windsurf", "mcp_config.json"),
    present: () => existsSync(path.join(HOME, ".codeium", "windsurf")),
    format: "json-mcpServers",
  },
];

/** Le lanceur de la ligne de commande et du serveur MCP, dans l'appli installée. */
export function cliPath(): string | undefined {
  const resources = process.resourcesPath;
  if (resources === undefined) return undefined;
  const file = path.join(resources, "cli", "mortex");
  return existsSync(file) ? file : undefined;
}

/** Configuration MCP à coller dans tout autre agent. */
export function mcpConfig(): string {
  return JSON.stringify(
    { mcpServers: { [SERVER]: { command: cliPath() ?? "mortex", args: ["mcp"] } } },
    null,
    2,
  );
}

async function readJson(file: string): Promise<Record<string, any>> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as Record<string, any>;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw new Error(`${file} could not be read as JSON; mORTEX leaves it untouched`, {
      cause: err,
    });
  }
}

async function writeJson(file: string, data: Record<string, unknown>): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

const TOML_HEADER = `[mcp_servers.${SERVER}]`;

function tomlWithout(text: string): string {
  const lines = text.split("\n");
  const out: string[] = [];
  let skipping = false;
  for (const line of lines) {
    if (line.trim() === TOML_HEADER) {
      skipping = true;
      continue;
    }
    if (skipping && /^\s*\[/.test(line)) skipping = false;
    if (!skipping) out.push(line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

export interface IAgentStatus {
  id: AgentId;
  name: string;
  present: boolean;
  connected: boolean;
  file: string;
}

export async function agentStatus(): Promise<IAgentStatus[]> {
  return Promise.all(
    AGENTS.map(async (agent) => {
      let connected: boolean;
      try {
        if (agent.format === "toml") {
          connected = (await readFile(agent.file, "utf8")).includes(TOML_HEADER);
        } else {
          const data = await readJson(agent.file);
          const key = agent.format === "json-servers" ? "servers" : "mcpServers";
          connected = data[key]?.[SERVER] !== undefined;
        }
      } catch {
        connected = false;
      }
      return {
        id: agent.id,
        name: agent.name,
        present: agent.present(),
        connected,
        file: agent.file,
      };
    }),
  );
}

/** La commande `claude` (Claude Code), si elle est installée : elle écrit sa configuration elle-même. */
function claudeCli(): string | undefined {
  return [
    path.join(HOME, ".local", "bin", "claude"),
    path.join(HOME, ".claude", "local", "claude"),
    "/opt/homebrew/bin/claude",
    "/usr/local/bin/claude",
  ].find((file) => existsSync(file));
}

function run(file: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 30_000 }, (err) => (err ? reject(err) : resolve())),
  );
}

export async function connectAgent(id: AgentId): Promise<void> {
  const agent = AGENTS.find((a) => a.id === id);
  const command = cliPath();
  if (agent === undefined) throw new Error(`unknown agent ${id}`);
  if (command === undefined)
    throw new Error("the mortex command is missing from this copy of mORTEX");
  if (agent.format === "toml") {
    let text = "";
    try {
      text = await readFile(agent.file, "utf8");
    } catch {
      // nouveau fichier
    }
    const block = `${TOML_HEADER}\ncommand = ${JSON.stringify(command)}\nargs = ["mcp"]\n`;
    const next = `${tomlWithout(text).trimEnd()}\n\n${block}`.replace(/^\n+/, "");
    await mkdir(path.dirname(agent.file), { recursive: true });
    await writeFile(agent.file, next, "utf8");
    return;
  }
  const claude = agent.id === "claude-code" ? claudeCli() : undefined;
  if (claude !== undefined) {
    await run(claude, ["mcp", "remove", "--scope", "user", SERVER]).catch(() => undefined);
    await run(claude, ["mcp", "add", "--scope", "user", SERVER, "--", command, "mcp"]);
    return;
  }
  const data = await readJson(agent.file);
  if (agent.format === "json-servers") {
    data.servers = { ...(data.servers ?? {}), [SERVER]: { type: "stdio", command, args: ["mcp"] } };
  } else {
    const entry: Record<string, unknown> = { command, args: ["mcp"] };
    if (agent.id === "claude-code") entry.type = "stdio";
    data.mcpServers = { ...(data.mcpServers ?? {}), [SERVER]: entry };
  }
  await writeJson(agent.file, data);
}

export async function disconnectAgent(id: AgentId): Promise<void> {
  const agent = AGENTS.find((a) => a.id === id);
  if (agent === undefined) return;
  if (agent.format === "toml") {
    try {
      await writeFile(agent.file, tomlWithout(await readFile(agent.file, "utf8")), "utf8");
    } catch {
      // rien à retirer
    }
    return;
  }
  const claude = agent.id === "claude-code" ? claudeCli() : undefined;
  if (claude !== undefined) {
    await run(claude, ["mcp", "remove", "--scope", "user", SERVER]).catch(() => undefined);
    return;
  }
  const data = await readJson(agent.file);
  const key = agent.format === "json-servers" ? "servers" : "mcpServers";
  if (data[key]?.[SERVER] === undefined) return;
  delete data[key][SERVER];
  await writeJson(agent.file, data);
}

// ---- la commande `mortex` dans le Terminal

const LINK = path.join(HOME, ".local", "bin", "mortex");

export async function commandStatus(): Promise<{
  installed: boolean;
  link: string;
  inPath: boolean;
}> {
  let installed: boolean;
  try {
    installed = (await lstat(LINK)).isSymbolicLink() && (await readlink(LINK)) === cliPath();
  } catch {
    installed = false;
  }
  const inPath = (process.env.PATH ?? "").split(":").includes(path.dirname(LINK));
  return { installed, link: LINK, inPath };
}

export async function installCommand(): Promise<void> {
  const target = cliPath();
  if (target === undefined)
    throw new Error("the mortex command is missing from this copy of mORTEX");
  await mkdir(path.dirname(LINK), { recursive: true });
  try {
    const stat = await lstat(LINK);
    if (!stat.isSymbolicLink())
      throw new Error(`${LINK} exists and is not a link; mORTEX leaves it untouched`);
    await unlink(LINK);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
  await symlink(target, LINK);
}

export async function uninstallCommand(): Promise<void> {
  try {
    if ((await lstat(LINK)).isSymbolicLink()) await unlink(LINK);
  } catch {
    // déjà absente
  }
}
