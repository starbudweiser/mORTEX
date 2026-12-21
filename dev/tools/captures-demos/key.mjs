import { connect, sleep } from "./lib.mjs";
const c = await connect();
const k = process.argv[2];
const mods = +(process.argv[3] ?? 0);
const vk = k.toUpperCase().charCodeAt(0);
for (const type of ["rawKeyDown", "keyUp"])
  await c.send("Input.dispatchKeyEvent", {
    type,
    modifiers: mods,
    key: k,
    code: "Key" + k.toUpperCase(),
    windowsVirtualKeyCode: vk,
  });
c.close();
