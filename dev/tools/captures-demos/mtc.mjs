// Client MCP minimal de mTAPES (mtapes-cli mcp), gardé ouvert pendant une prise : call(outil, arguments)
import { spawn } from "node:child_process";
const CLI =
  "/Users/stephan/Applications/Applications Personnelles/mTAPES.app/Contents/MacOS/mtapes-cli";
export async function mtapes() {
  const p = spawn(CLI, ["mcp"], { stdio: ["pipe", "pipe", "pipe"] });
  let buf = "";
  const pend = new Map();
  let id = 0;
  p.stdout.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const l = buf.slice(0, i);
      buf = buf.slice(i + 1);
      try {
        const m = JSON.parse(l);
        if (m.id && pend.has(m.id)) {
          pend.get(m.id)(m);
          pend.delete(m.id);
        }
      } catch {}
    }
  });
  const rpc = (method, params) =>
    new Promise((res) => {
      const i = ++id;
      pend.set(i, res);
      p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: i, method, params }) + "\n");
    });
  await rpc("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "claude-code", version: "1" },
  });
  p.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  return {
    call: async (name, args = {}) => {
      const r = await rpc("tools/call", { name, arguments: args });
      const t = r.result?.content?.[0]?.text;
      if (r.result?.isError || r.error)
        throw new Error(name + " : " + (t ?? JSON.stringify(r.error)));
      try {
        return JSON.parse(t);
      } catch {
        return t;
      }
    },
    close: () => {
      p.stdin.end();
      p.kill();
    },
  };
}
