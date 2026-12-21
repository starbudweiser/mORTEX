// node live.mjs '<expression utilisant window.__vortexLive>'  (attache d'abord attach.js)
import fs from "node:fs";
const attach = fs
  .readFileSync(
    "/Volumes/SKYRIM/TOOLS/MAC/mORTEX/.claude/skills/live-test/scripts/attach.js",
    "utf8",
  )
  .replace(/^\/\/.*$/gm, "")
  .trim()
  .replace(/;$/, "");
const list = await (await fetch("http://127.0.0.1:9222/json/list")).json();
const page = list.find((p) => p.type === "page" && p.url.includes("index.html"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => {
  ws.onopen = r;
  ws.onerror = j;
});
let id = 0;
const pend = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) {
    pend.get(d.id)(d);
    pend.delete(d.id);
  }
};
const send = (method, params = {}) =>
  new Promise((res) => {
    const i = ++id;
    pend.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const ev = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  return (
    r.result?.result?.value ??
    r.result?.exceptionDetails?.exception?.description ??
    r.result?.exceptionDetails?.text
  );
};
const a = await ev(`(${attach})()`);
if (typeof a === "string" && /Error/.test(a)) {
  console.log("attach:", a);
}
const out = await ev(process.argv[2]);
console.log(typeof out === "string" ? out : JSON.stringify(out, null, 1));
ws.close();
