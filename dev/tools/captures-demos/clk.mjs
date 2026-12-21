// node clk.mjs "<texte>" [idx]  : clic CDP sur le texte visible
import { connect, FIND, sleep } from "./lib.mjs";
const c = await connect();
const v = await c.ev(FIND(process.argv[2], +(process.argv[3] ?? 0)));
if (!v) {
  console.log("introuvable");
  process.exit(1);
}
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
console.log("clic", x, y);
c.close();
