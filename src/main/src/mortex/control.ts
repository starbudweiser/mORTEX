/**
 * mORTEX : API de commande locale, pour la ligne de commande `mortex` et le serveur MCP.
 *
 * Un petit serveur HTTP n'écoute que sur 127.0.0.1, sur un port libre, et n'accepte que les
 * requêtes portant le jeton tiré au lancement. Port, jeton et pid sont écrits dans
 * `mortex-control.json` (dossier de données de l'appli, droits 600) ; le fichier est retiré
 * à la fermeture. Les commandes sont exécutées par le renderer, qui tient l'état et le moteur.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { unlinkSync, writeFileSync } from "node:fs";
import { open as openFile, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";

import { app, type BrowserWindow } from "electron";

import { getMortexPath } from "../getMortexPath";
import { betterIpcMain } from "../ipc";
import { log } from "../logging";

export const CONTROL_FILE = "mortex-control.json";

/**
 * Lectures : réponse rapide attendue. Tout le reste peut attendre l'accord de l'utilisateur
 * (réglage « Demander mon accord ») puis un déploiement ou une installation : 30 min.
 * Même liste que READ_ONLY_COMMANDS dans le moteur de l'interface (agentApproval.ts).
 */
const QUICK_COMMANDS = new Set([
  "status",
  "games",
  "profiles",
  "mods",
  "plugins",
  "snapshots",
  "collections",
  "collection.progress",
  "collection.url",
  "mods.conflicts",
  "state.get",
  "dialogs",
  "notifications",
  "fomod",
  "page.open",
  "downloads",
  "tools",
  "settings",
  "crashes",
  "saves",
  "saves.mod",
  "versions",
  "files.find",
  "files.check",
  "textures.weight",
  "disk.usage",
  "bottle",
  "plugins.problems",
]);

interface IPending {
  resolve: (value: { ok: boolean; payload: unknown }) => void;
  timer: NodeJS.Timeout;
}

export interface IControlHost {
  window: () => BrowserWindow | null;
  /** lien nxm:// ou https:// à télécharger (et installer) par le chemin habituel */
  openUrl: (url: string, install: boolean) => void;
  /** « Lancer » comme depuis l'icône de la barre des menus */
  launchGame: () => void;
}

let server: Server | undefined;
let controlPath: string | undefined;
const pending = new Map<string, IPending>();

function send(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(text);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.setEncoding("utf8");
    req.on("data", (chunk: string) => {
      data += chunk;
      if (data.length > 1_000_000) reject(new Error("request too large"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

/** Les dernières lignes du journal de l'appli, filtrées au besoin. */
async function tailLog(args: Record<string, unknown>): Promise<string[]> {
  const lines = Math.min(Math.max(Number(args.lines) || 100, 1), 2000);
  const search = typeof args.search === "string" ? args.search.toLowerCase() : undefined;
  const level = typeof args.level === "string" ? args.level.toUpperCase().slice(0, 4) : undefined;
  const file = path.join(getMortexPath("userData"), "mortex.log");
  const handle = await openFile(file, "r");
  try {
    const { size } = await handle.stat();
    const length = Math.min(size, 4 * 1024 * 1024);
    const buffer = Buffer.alloc(length);
    await handle.read(buffer, 0, length, size - length);
    return buffer
      .toString("utf8")
      .split("\n")
      .filter((line) => line.trim() !== "")
      .filter((line) => level === undefined || line.includes(`[${level}]`))
      .filter((line) => search === undefined || line.toLowerCase().includes(search))
      .slice(-lines);
  } finally {
    await handle.close();
  }
}

/** L'interface a branché son écoute des commandes : avant, une demande se perdrait. */
let rendererListening = false;

function toRenderer(
  host: IControlHost,
  command: string,
  args: Record<string, unknown>,
): Promise<{ ok: boolean; payload: unknown }> {
  const win = host.window();
  if (win === null || win.isDestroyed() || !rendererListening) {
    return Promise.resolve({
      ok: false,
      payload: "mORTEX is still starting, try again in a moment.",
    });
  }
  const id = randomUUID();
  return new Promise((resolve) => {
    const timeout = QUICK_COMMANDS.has(command) ? 60_000 : 30 * 60_000;
    // un changement attend peut-être l'accord : le Dock le signale sans voler le focus
    if (!QUICK_COMMANDS.has(command) && !win.isFocused()) {
      app.dock?.bounce("informational");
    }
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve({ ok: false, payload: `No answer from mORTEX after ${timeout / 1000} s.` });
    }, timeout);
    pending.set(id, { resolve, timer });
    win.webContents.send("mortex:control-request", id, command, args);
  });
}

async function handle(
  host: IControlHost,
  req: IncomingMessage,
  res: ServerResponse,
  token: string,
) {
  if (req.headers["x-mortex-token"] !== token) {
    send(res, 403, { ok: false, error: "bad token" });
    return;
  }
  if (req.method === "GET" && req.url === "/ping") {
    send(res, 200, { ok: true, result: { pid: process.pid, version: app.getVersion() } });
    return;
  }
  if (req.method !== "POST" || req.url !== "/command") {
    send(res, 404, { ok: false, error: "unknown route" });
    return;
  }
  let body: { command?: string; args?: Record<string, unknown> };
  try {
    body = JSON.parse((await readBody(req)) || "{}") as typeof body;
  } catch {
    send(res, 400, { ok: false, error: "invalid JSON" });
    return;
  }
  const command = String(body.command ?? "");
  const args = body.args ?? {};

  // un lien et un fichier à la fois : l'accord montrerait l'un et installerait l'autre
  if (command === "install" && args.url !== undefined && args.path !== undefined) {
    send(res, 400, { ok: false, error: "give either url or path, not both" });
    return;
  }

  // ce que le processus principal fait lui-même, par les chemins existants, après l'accord
  if (command === "play" || (command === "install" && typeof args.url === "string")) {
    const { _agent, _reason, ...rest } = args;
    const approval = await toRenderer(host, "approval.ask", {
      _agent,
      _reason,
      changes: [{ command, args: rest }],
    });
    if (!approval.ok) {
      send(res, 400, { ok: false, error: approval.payload });
      return;
    }
  }
  if (command === "play") {
    host.launchGame();
    send(res, 200, { ok: true, result: { started: true } });
    return;
  }
  if (command === "install" && typeof args.url === "string") {
    host.openUrl(args.url, args.install !== false);
    send(res, 200, { ok: true, result: { queued: args.url } });
    return;
  }
  if (command === "window.screenshot") {
    const win = host.window();
    if (win === null || win.isDestroyed()) {
      send(res, 400, { ok: false, error: "the mORTEX window is not open" });
      return;
    }
    const image = await win.webContents.capturePage();
    const asked = typeof args.path === "string" && args.path !== "" ? args.path : undefined;
    if (asked !== undefined && !/\.png$/i.test(asked)) {
      send(res, 400, { ok: false, error: "the screenshot path must end in .png" });
      return;
    }
    const file = asked ?? path.join(os.tmpdir(), `mortex-window-${randomUUID()}.png`);
    // jamais par-dessus un fichier existant
    try {
      await writeFile(file, image.toPNG(), { flag: "wx" });
    } catch (err) {
      send(res, 400, { ok: false, error: `could not write ${file}: ${String(err)}` });
      return;
    }
    const size = image.getSize();
    send(res, 200, { ok: true, result: { path: file, width: size.width, height: size.height } });
    return;
  }
  if (command === "log.tail") {
    send(res, 200, { ok: true, result: await tailLog(args) });
    return;
  }
  if (command === "window.show") {
    const win = host.window();
    const shown = win !== null && process.env.VORTEX_E2E_HEADLESS !== "1";
    if (shown) {
      win.show();
    }
    send(res, 200, { ok: true, result: { shown } });
    return;
  }

  const answer = await toRenderer(host, command, args);
  send(
    res,
    answer.ok ? 200 : 400,
    answer.ok ? { ok: true, result: answer.payload } : { ok: false, error: answer.payload },
  );
}

export function startControlServer(host: IControlHost): void {
  if (server !== undefined) return;
  const token = randomBytes(24).toString("hex");

  betterIpcMain.on("mortex:control-ready", () => {
    rendererListening = true;
  });

  betterIpcMain.on("mortex:control-reply", (_event, id: string, ok: boolean, payload: unknown) => {
    const entry = pending.get(id);
    if (entry === undefined) return;
    clearTimeout(entry.timer);
    pending.delete(id);
    entry.resolve({ ok, payload });
  });

  server = createServer((req, res) => {
    handle(host, req, res, token).catch((err: unknown) =>
      send(res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) }),
    );
  });
  server.listen(0, "127.0.0.1", () => {
    const address = server?.address();
    if (address === null || address === undefined || typeof address === "string") return;
    controlPath = path.join(getMortexPath("userData"), CONTROL_FILE);
    try {
      writeFileSync(
        controlPath,
        JSON.stringify({ pid: process.pid, port: address.port, token, version: app.getVersion() }),
        { mode: 0o600 },
      );
      log("info", "mORTEX control API listening", { port: address.port });
    } catch (err) {
      log("warn", "could not write the control file", { error: (err as Error).message });
    }
  });
  server.on("error", (err) => log("warn", "control API error", { error: err.message }));

  app.on("will-quit", () => {
    server?.close();
    if (controlPath !== undefined) {
      try {
        unlinkSync(controlPath);
      } catch {
        // déjà retiré
      }
    }
  });
}
