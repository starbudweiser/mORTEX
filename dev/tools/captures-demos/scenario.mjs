// scenario.mjs <langue> <nom-de-prise> [--dry] : joue la démo principale sur la fenêtre de test, filmée par mTAPES (sauf --dry)
import fs from "node:fs";

import { connect, sleep } from "./lib.mjs";
import { mtapes } from "./mtc.mjs";

const [lang = "en", take = "t", ...flags] = process.argv.slice(2);
const DRY = flags.includes("--dry");
const L = {
  en: {
    pill: "Missing master",
    agent: "Your agent asks before every change",
    Home: "Home",
    Mods: "Mods",
    Plugins: "Plugins",
    TM: "Time Machine",
    clean: "Clean…",
    cleanBtn: "Clean",
    resolve: "Resolve…",
    compare: "Compare",
    cancel: "Cancel",
    apply: "Apply (1)",
    more: "More",
    q: "mods",
    ch: [
      "Your setup at a glance",
      "⌘K goes anywhere",
      "Every mod, with its details",
      "Clean a plugin in one click",
      "⌘Z puts the original back",
      "Resolve conflicts in one sheet",
      "A restore point before every deployment",
      "Your agent asks before every change",
    ],
  },
  fr: {
    pill: "Maître manquant",
    agent: "Votre agent demande avant chaque changement",
    Home: "Accueil",
    Mods: "Mods",
    Plugins: "Plugins",
    TM: "Time Machine",
    clean: "Nettoyer…",
    cleanBtn: "Nettoyer",
    resolve: "Résoudre…",
    compare: "Comparer",
    cancel: "Annuler",
    apply: "Appliquer (1)",
    more: "Plus",
    q: "mod",
    ch: [
      "Votre installation en un coup d’œil",
      "⌘K mène partout",
      "Chaque mod, avec ses détails",
      "Nettoyer un plugin en un clic",
      "⌘Z remet l’original",
      "Résoudre les conflits en une feuille",
      "Un point de restauration avant chaque déploiement",
      "Votre agent demande avant chaque changement",
    ],
  },
  es: {
    pill: "Falta un maestro",
    agent: "Tu agente pregunta antes de cada cambio",
    Home: "Inicio",
    Mods: "Mods",
    Plugins: "Plugins",
    TM: "Time Machine",
    clean: "Limpiar…",
    cleanBtn: "Limpiar",
    resolve: "Resolver…",
    compare: "Comparar",
    cancel: "Cancelar",
    apply: "Aplicar (1)",
    more: "Más",
    q: "mod",
    ch: [
      "Tu instalación de un vistazo",
      "⌘K va a cualquier parte",
      "Cada mod, con sus detalles",
      "Limpia un plugin con un clic",
      "⌘Z devuelve el original",
      "Resuelve los conflictos en una hoja",
      "Un punto de restauración antes de cada despliegue",
      "Tu agente pregunta antes de cada cambio",
    ],
  },
  it: {
    pill: "Master mancante",
    agent: "Il tuo agente chiede prima di ogni modifica",
    Home: "Home",
    Mods: "Mod",
    Plugins: "Plugin",
    TM: "Time Machine",
    clean: "Pulisci…",
    cleanBtn: "Pulisci",
    resolve: "Risolvi…",
    compare: "Confronta",
    cancel: "Annulla",
    apply: "Applica (1)",
    more: "Altro",
    q: "mod",
    ch: [
      "La tua installazione a colpo d’occhio",
      "⌘K porta ovunque",
      "Ogni mod, con i suoi dettagli",
      "Pulisci un plugin con un clic",
      "⌘Z ripristina l’originale",
      "Risolvi i conflitti in un’unica scheda",
      "Un punto di ripristino prima di ogni distribuzione",
      "Il tuo agente chiede prima di ogni modifica",
    ],
  },
}[lang];

const c = await connect();
const ev = c.ev,
  send = c.send;
const Z = await ev(`1920 / innerWidth`);
let cx = 1500,
  cy = 60;
const marks = [];
let mt = null;
let t0 = Date.now();
const now = () => (Date.now() - t0) / 1000;
const mark = async (kind, label, x, y) => {
  let vt = null;
  if (mt) {
    const a = { kind, label };
    if (x !== undefined) {
      a.x = Math.round(x * Z);
      a.y = Math.round(y * Z);
      a.space = "window";
    }
    const r = await mt.call("tapes_mark", a);
    vt = r.video_time_s;
  }
  marks.push({ kind, label, t: vt ?? now(), x, y });
  console.log((vt ?? now()).toFixed(1).padStart(5), kind, label ?? "");
};

// curseur dessiné dans la page + onde de clic à la couleur de l'appli
await ev(
  `(()=>{ document.getElementById('__cur')?.remove(); const c=document.createElement('div'); c.id='__cur'; c.style.cssText='position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:28px;height:28px;transform:translate(${cx}px,${cy}px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))'; c.innerHTML='<svg width="28" height="28" viewBox="0 0 26 26"><path d="M3 2 L3 20 L8 15.5 L11.5 23 L14.5 21.7 L11 14.5 L18 14.5 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>'; document.body.appendChild(c); if(!document.getElementById('__curcss')){ const st=document.createElement('style'); st.id='__curcss'; st.textContent='@keyframes __rip{from{transform:scale(.25);opacity:.95}to{transform:scale(1.5);opacity:0}}'; document.head.appendChild(st); window.__curMove=e=>{const c=document.getElementById('__cur'); if(c) c.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'}; window.__curDown=e=>{const r=document.createElement('div'); r.style.cssText='position:fixed;left:'+(e.clientX-20)+'px;top:'+(e.clientY-20)+'px;width:40px;height:40px;border-radius:50%;border:3px solid #f59e0b;pointer-events:none;z-index:2147483646;animation:__rip .5s ease-out forwards'; document.body.appendChild(r); setTimeout(()=>r.remove(),560)}; addEventListener('mousemove',window.__curMove,true); addEventListener('mousedown',window.__curDown,true); } })()`,
);

const move = async (x, y, ms = 560) => {
  const n = Math.max(10, Math.round(ms / 16)),
    x0 = cx,
    y0 = cy,
    dx = x - x0,
    dy = y - y0,
    d = Math.hypot(dx, dy) || 1,
    px = -dy / d,
    py = dx / d,
    bend = Math.min(40, d * 0.06);
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
      k = Math.sin(Math.PI * e) * bend;
    await send("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: x0 + dx * e + px * k,
      y: y0 + dy * e + py * k,
    });
    await sleep(16);
  }
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  cx = x;
  cy = y;
};
const click = async (x, y, label) => {
  await move(x, y);
  await sleep(140);
  await mark("click", label, x, y);
  await send("Input.dispatchMouseEvent", {
    type: "mousePressed",
    x,
    y,
    button: "left",
    buttons: 1,
    clickCount: 1,
  });
  await sleep(80);
  await send("Input.dispatchMouseEvent", {
    type: "mouseReleased",
    x,
    y,
    button: "left",
    clickCount: 1,
  });
};
const rectOf = async (expr) => {
  const v = await ev(expr);
  if (!v || typeof v !== "string" || !v.startsWith("["))
    throw new Error("introuvable : " + expr.slice(0, 90) + " -> " + v);
  return JSON.parse(v);
};
const textExpr = (text, idx = 0) =>
  `(() => { const t = ${JSON.stringify(text)}; const els = [...document.querySelectorAll('button, a, [role=button], [role=tab], [role=menuitem], [role=option], li, div, span')].filter(e => (e.innerText||'').trim() === t && e.offsetParent !== null && e.getBoundingClientRect().width > 0); els.sort((a,b)=>{const ra=a.getBoundingClientRect(), rb=b.getBoundingClientRect(); return ra.width*ra.height-rb.width*rb.height}); const e = els.at(${idx}); if (!e) return null; const r = e.getBoundingClientRect(); return JSON.stringify([r.x + r.width/2, r.y + r.height/2]); })()`;
const clickText = async (text, label, idx = 0) => {
  const [x, y] = await rectOf(textExpr(text, idx));
  await click(x, y, label ?? text);
};
const rowMore = (name) =>
  `(() => { const t = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && (e.innerText||'').trim() === ${JSON.stringify(name)} && e.offsetParent); let r = t; while (r && !r.querySelector('button[aria-label=${JSON.stringify(L.more)}]')) r = r.parentElement; const b = r.querySelector('button[aria-label=${JSON.stringify(L.more)}]'); const q = b.getBoundingClientRect(); return JSON.stringify([q.x+q.width/2, q.y+q.height/2]); })()`;
const dlgBtn = async (idx, label) => {
  const v = await ev(
    `(() => { const d = [...document.querySelectorAll('[role=dialog],[aria-modal=true]')].at(-1); const bs = [...d.querySelectorAll('button')].filter(b => b.offsetParent && b.innerText.trim()); const b = bs.at(${idx}); const r = b.getBoundingClientRect(); return JSON.stringify([r.x + r.width/2, r.y + r.height/2]); })()`,
  );
  const [x, y] = JSON.parse(v);
  await click(x, y, label);
};
const lastMenuItem = async (label) => {
  const v = await ev(
    `(() => { const e = [...document.querySelectorAll('[role=menuitem]')].at(-1); const r = e.getBoundingClientRect(); return JSON.stringify([r.x + r.width/2, r.y + r.height/2]); })()`,
  );
  const [x, y] = JSON.parse(v);
  await click(x, y, label);
};
const key = async (k, mods = 0) => {
  const vk = k.toUpperCase().charCodeAt(0);
  await send("Input.dispatchKeyEvent", {
    type: "rawKeyDown",
    modifiers: mods,
    key: k,
    code: "Key" + k.toUpperCase(),
    windowsVirtualKeyCode: vk,
  });
  await send("Input.dispatchKeyEvent", {
    type: "keyUp",
    modifiers: mods,
    key: k,
    code: "Key" + k.toUpperCase(),
    windowsVirtualKeyCode: vk,
  });
};
const enter = async () => {
  await send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key: "Enter",
    code: "Enter",
    windowsVirtualKeyCode: 13,
    text: "\r",
  });
  await send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key: "Enter",
    code: "Enter",
    windowsVirtualKeyCode: 13,
  });
};
const typeText = async (s, gap = 130) => {
  for (const ch of s) {
    await send("Input.dispatchKeyEvent", { type: "keyDown", text: ch, key: ch });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: ch });
    await sleep(gap);
  }
};

// ---- départ ----
const win = DRY
  ? null
  : await (async () => {
      const m = await mtapes();
      const tg = await m.call("tapes_list_targets", { kind: "window" });
      const w = tg.find((x) => x.app === "mORTEX");
      if (!w) throw new Error("fenêtre mORTEX introuvable");
      mt = m;
      return w;
    })();
await sleep(500);
if (!DRY) {
  const r = await mt.call("tapes_start", {
    target: "window",
    window_id: win.window_id,
    name: `mortex-demo-${lang}-${take}`,
    client: "Claude Code",
    profile: "max",
    max_seconds: 90,
  });
  console.log("prise", r.tape_path);
}
t0 = Date.now();
await sleep(700);
await mark("chapter", L.ch[0]);
await sleep(2600); // Accueil
await mark("chapter", L.ch[1]);
await key("k", 4);
await sleep(700); // ⌘K
await mark("key", "⌘K");
await typeText(L.q, 120);
await sleep(900);
{
  const sel = await ev(
    `document.querySelector('[role=option][aria-selected=true]')?.innerText.trim()`,
  );
  if (sel !== L.Mods) throw new Error("⌘K : sélection " + sel);
}
await enter();
await sleep(900); // page Mods
if (
  !(await ev(
    `/(status|statut|état|estado|stato)/i.test(document.querySelector("main")?.innerText ?? document.body.innerText) && !/Search collections|Rechercher des collections/i.test(document.body.innerText)`,
  ))
)
  throw new Error("⌘K n’a pas ouvert Mods");
await mark("chapter", L.ch[2]);
await clickText("Cozy Interiors", "Cozy Interiors");
await sleep(2200); // panneau de détail
await mark("chapter", L.ch[3]);
await clickText(L.Plugins, L.Plugins);
await sleep(800);
await clickText("RebalancedSpells.esp", "RebalancedSpells.esp");
await sleep(800);
{
  const [x, y] = await rectOf(rowMore("RebalancedSpells.esp"));
  await click(x, y, L.more);
}
await sleep(500);
await lastMenuItem(L.clean);
await sleep(2800); // feuille de confirmation « Nettoyer »
await dlgBtn(-1, L.cleanBtn);
await sleep(1700); // nettoyage sur place
await mark("chapter", L.ch[4]);
await key("z", 4);
await mark("key", "⌘Z");
await sleep(1100);
{
  const [x, y] = await rectOf(rowMore("RebalancedSpells.esp"));
  await click(x, y, L.more);
}
await sleep(500);
await lastMenuItem(L.clean);
await sleep(1800); // l'original est revenu : mêmes chiffres
await dlgBtn(-2, L.cancel);
await sleep(600);
await mark("chapter", L.ch[5]);
await clickText(L.pill, L.pill);
await sleep(2600);
await dlgBtn(-1, "Apply");
await sleep(1800);
await mark("chapter", L.ch[7]);
await ev(`window.dispatchEvent(new Event("mortex-open-agents"))`);
await sleep(3800);
await dlgBtn(-1, "Close");
await sleep(700);
await mark("chapter", L.ch[6]);
await clickText(L.TM, L.TM);
await sleep(1000);
await clickText(L.compare, L.compare);
await sleep(3000);
await mark("chapter", "fin");
let out = null;
if (!DRY) {
  out = await mt.call("tapes_stop", {});
  console.log("arrêt", JSON.stringify(out));
  mt.close();
}
fs.writeFileSync(
  `/private/tmp/claude-501/s/595786552149/scratchpad/demo/takes/${take}/marks-${lang}.json`,
  JSON.stringify({ lang, marks, out }, null, 1),
);
await ev(
  `(()=>{ document.getElementById('__cur')?.remove(); removeEventListener('mousemove',window.__curMove,true); removeEventListener('mousedown',window.__curDown,true); document.getElementById('__curcss')?.remove(); })()`,
);
c.close();
