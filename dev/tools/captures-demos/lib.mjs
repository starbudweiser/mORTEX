// Bibliothèque CDP pour mORTEX : connexion, évaluation, clic par texte, touches, curseur dessiné dans la page.
import fs from "node:fs";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function connect() {
  const list = await (await fetch("http://127.0.0.1:9444/json/list")).json();
  const page = list.find((p) => p.type === "page" && p.url.includes("index.html"));
  if (!page) throw new Error("page mORTEX introuvable");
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
    const r = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    return (
      r.result?.result?.value ??
      (r.result?.exceptionDetails
        ? "EXC " +
          (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text)
        : undefined)
    );
  };
  return { send, ev, ws, targetId: page.id, close: () => ws.close() };
}
export async function setWindow(targetId, width, height) {
  const v = await (await fetch("http://127.0.0.1:9444/json/version")).json();
  const ws = new WebSocket(v.webSocketDebuggerUrl);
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
  const w = await send("Browser.getWindowForTarget", { targetId });
  const r = await send("Browser.setWindowBounds", {
    windowId: w.result.windowId,
    bounds: { width, height, windowState: "normal" },
  });
  const g = await send("Browser.getWindowForTarget", { targetId });
  ws.close();
  return g.result.bounds;
}
export function attachJs() {
  return fs
    .readFileSync(
      "/Volumes/SKYRIM/TOOLS/MAC/mORTEX/.claude/skills/live-test/scripts/attach.js",
      "utf8",
    )
    .replace(/^\/\/.*$/gm, "")
    .trim()
    .replace(/;$/, "");
}
// texte visible exact -> centre (coordonnées CSS) du n-ième candidat visible
export const FIND = (text, idx = 0) =>
  `(() => { const t = ${JSON.stringify(text)}; const els = [...document.querySelectorAll('button, a, [role=button], [role=tab], [role=menuitem], [role=option], li, div, span')].filter(e => (e.innerText||'').trim() === t && e.offsetParent !== null && e.getBoundingClientRect().width > 0); const e = els.at(${idx}); if (!e) return null; e.scrollIntoView({block:'nearest'}); const r = e.getBoundingClientRect(); return JSON.stringify([r.x + r.width/2, r.y + r.height/2, els.length]); })()`;
