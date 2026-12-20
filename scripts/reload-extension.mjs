#!/usr/bin/env node
// Builds one bundled extension, copies it into the running dev app and reloads the renderer.
// Usage: node scripts/reload-extension.mjs [nx-project] [--no-reload]
// Default project: game-reddeadredemption2. Reload needs `pnpm run dev` (remote debugging on 9222).

import { spawnSync } from "node:child_process";
import { join } from "node:path";

const WORKSPACE = join(import.meta.dirname, "..");
const CDP_PORT = process.env.VORTEX_CDP_PORT ?? "9222";
const args = process.argv.slice(2);
const project = args.find((arg) => !arg.startsWith("--")) ?? "game-reddeadredemption2";
const reload = !args.includes("--no-reload");

function run(command, commandArgs, env = {}) {
  console.log(`> ${command} ${commandArgs.join(" ")}`);
  const result = spawnSync(command, commandArgs, {
    cwd: WORKSPACE,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

async function reloadRenderer() {
  let targets;
  try {
    targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json();
  } catch {
    console.warn(`No app on port ${CDP_PORT}. Start it with "pnpm run dev", then reload manually.`);
    return;
  }
  const page = targets.find((t) => t.type === "page" && t.url.endsWith("/build/index.html"));
  if (page === undefined) {
    console.warn("Main window not found; reload manually.");
    return;
  }
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", () => {
      socket.send(
        JSON.stringify({
          id: 1,
          method: "Runtime.evaluate",
          params: { expression: "location.reload()" },
        }),
      );
    });
    socket.addEventListener("message", (event) => {
      if (JSON.parse(event.data).id === 1) {
        socket.close();
        resolve();
      }
    });
    socket.addEventListener("error", reject);
  });
  console.log("Reloaded the mORTEX window.");
}

// Native dependencies in the build graph need these with Apple clang.
const nativeEnv =
  process.platform === "darwin" ? { CXXFLAGS: "-fexceptions", GYP_DEFINES: "clang=1" } : {};
run("pnpm", ["nx", "run", `${project}:build`], nativeEnv);
run("node", ["src/main/copy-extensions.mjs"]);
if (reload) {
  await reloadRenderer();
}
