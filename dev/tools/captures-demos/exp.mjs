import { connect, sleep, FIND } from "./lib.mjs";
const c = await connect();
const lang = process.argv[2];
const ck = async (x, y) => {
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"])
    await c.send("Input.dispatchMouseEvent", {
      type,
      x,
      y,
      button: "left",
      clickCount: 1,
      buttons: type === "mousePressed" ? 1 : 0,
    });
};
await c.ev(`window.__vortexLive.store.dispatch({type:"SET_USER_LANGUAGE", payload:"${lang}"})`);
await sleep(2500);
const dlg = () =>
  c.ev(
    `(()=>{const d=[...document.querySelectorAll('[role=dialog],[aria-modal=true]')].at(-1); return d? d.innerText.replace(/\\n+/g,' | '):'(aucune)'})()`,
  );
// nav Plugins
await c.ev(
  `[...document.querySelectorAll('nav a, aside a, aside button, nav button')].find(e=>/^Plug/.test(e.innerText.trim()))?.click()`,
);
await sleep(1500);
const pill = await c.ev(
  `(()=>{const r=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&e.innerText?.trim()==='SkylineAddon.esp'&&e.offsetParent); let p=r; while(p&&!p.querySelector('button[aria-label]')) p=p.parentElement; return p.innerText.replace(/\\n+/g,' | ')})()`,
);
console.log(lang, "ROW:", pill);
const pv = await c.ev(
  `(()=>{const r=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&e.innerText?.trim()==='SkylineAddon.esp'&&e.offsetParent); let p=r; while(p&&!p.querySelector('button[aria-label]')) p=p.parentElement; const lines=p.innerText.split('\\n').map(x=>x.trim()).filter(Boolean); const want=lines.at(-1); const els=[...p.querySelectorAll('*')].filter(x=>x.innerText?.trim()===want); els.sort((a,b)=>a.getBoundingClientRect().width-b.getBoundingClientRect().width); const e=els[0]; const q=e.getBoundingClientRect(); return JSON.stringify([q.x+q.width/2,q.y+q.height/2,want])})()`,
);
const [x, y, t] = JSON.parse(pv);
console.log("pastille:", t);
await ck(x, y);
await sleep(1800);
console.log("SHEET:", await dlg());
await c.send("Input.dispatchKeyEvent", {
  type: "keyDown",
  key: "Escape",
  code: "Escape",
  windowsVirtualKeyCode: 27,
});
await c.send("Input.dispatchKeyEvent", {
  type: "keyUp",
  key: "Escape",
  code: "Escape",
  windowsVirtualKeyCode: 27,
});
await sleep(900);
// menu rebalanced
const mv = await c.ev(
  `(()=>{const t=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&e.innerText?.trim()==='RebalancedSpells.esp'&&e.offsetParent);let r=t;while(r&&!r.querySelector('button[aria-label]'))r=r.parentElement;const bs=r.querySelectorAll('button[aria-label]');const q=bs[bs.length-1].getBoundingClientRect();return JSON.stringify([q.x+q.width/2,q.y+q.height/2,bs[bs.length-1].getAttribute('aria-label')])})()`,
);
const [mx, my, ml] = JSON.parse(mv);
console.log("more aria:", ml);
await ck(mx, my);
await sleep(800);
console.log(
  "MENU:",
  await c.ev(`[...document.querySelectorAll('[role=menuitem]')].map(e=>e.innerText).join(' | ')`),
);
await c.ev(`[...document.querySelectorAll('[role=menuitem]')].at(-1).click()`);
await sleep(1500);
console.log("CLEAN:", await dlg());
await c.send("Input.dispatchKeyEvent", {
  type: "keyDown",
  key: "Escape",
  code: "Escape",
  windowsVirtualKeyCode: 27,
});
await c.send("Input.dispatchKeyEvent", {
  type: "keyUp",
  key: "Escape",
  code: "Escape",
  windowsVirtualKeyCode: 27,
});
await sleep(800);
c.close();
