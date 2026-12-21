import { connect, sleep } from "./lib.mjs";
const c = await connect();
const v = await c.ev(
  `(()=>{const t=[...document.querySelectorAll("*")].find(e=>e.children.length===0&&e.innerText?.trim()===${JSON.stringify(process.argv[2])}&&e.offsetParent);let r=t;while(r&&!r.querySelector("button[aria-label=More]"))r=r.parentElement;const q=r.querySelector("button[aria-label=More]").getBoundingClientRect();return JSON.stringify([q.x+q.width/2,q.y+q.height/2])})()`,
);
const [x, y] = JSON.parse(v);
for (const type of ["mouseMoved", "mousePressed", "mouseReleased"])
  await c.send("Input.dispatchMouseEvent", {
    type,
    x,
    y,
    button: "left",
    clickCount: 1,
    buttons: type === "mousePressed" ? 1 : 0,
  });
c.close();
