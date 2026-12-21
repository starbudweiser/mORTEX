// setup.mjs <lang> : prépare le profil de la prise (jeu, 13 mods, déploiements, points, plugin désactivé). L'appli tourne déjà (voir run.sh).
import { connect, sleep, setWindow, attachJs, FIND } from "./lib.mjs";
const lang = process.argv[2] ?? "en";
const c = await connect();
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
await c.ev(`window.resizeTo(1920,1080)`);
await sleep(800);
await c.ev(`(${attachJs()})()`);
await c.ev(`window.__vortexLive.store.dispatch({type:"SET_ZOOM_FACTOR", payload:1.35})`);
await sleep(1200);
log("fenêtre", await c.ev(`JSON.stringify([innerWidth,innerHeight,devicePixelRatio])`));
await sleep(1500);
log("attach", (await c.ev(`(${attachJs()})()`))?.toString().slice(0, 80));
await c.ev(`window.__vortexLive.store.dispatch({type:"SET_USER_LANGUAGE", payload:"en"})`);
await sleep(2500);
const click = async (text, idx = 0) => {
  const v = await c.ev(FIND(text, idx));
  if (!v) throw new Error("introuvable : " + text);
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
  log("clic", text);
};
await click("Games");
await sleep(1500);
await click("Add game");
for (let i = 0; i < 40; i++) {
  const g = await c.ev(`window.__vortexLive.summary().activeGame`);
  if (g === "skyrimse") break;
  await sleep(1000);
}
await sleep(3000);
const install = async (names) =>
  c.ev(
    `(async () => { const api = window.__vortexLive.api; const dir = "/private/tmp/claude-501/s/595786552149/scratchpad/demo/fake/archives/"; const out = []; for (const n of ${JSON.stringify(names)}) { out.push(await new Promise((res) => { api.events.emit("start-install", dir + n + ".zip", (err, id) => res(err ? "ERR " + err.message : "ok")); setTimeout(() => res("timeout"), 60000); })); } return out.join(","); })()`,
  );
const rename = async () =>
  c.ev(
    `(() => { const s = window.__vortexLive.state(); const st = window.__vortexLive.store; for (const id of Object.keys(s.persistent.mods.skyrimse)) { const mm = id.match(/^(.*)-(\\d+\\.\\d+\\.\\d+)$/); if (!mm) continue; st.dispatch({type:"SET_MOD_ATTRIBUTES", payload:{gameId:"skyrimse", modId:id, attributes:{name:mm[1], customFileName:mm[1], logicalFileName:mm[1], version:mm[2].replace(/\\.0\\.0$/, ".0")}}}); } return "ok" })()`,
  );
const deploy = async () =>
  c.ev(
    `(async () => { const api = window.__vortexLive.api; return await new Promise((res)=>api.events.emit("deploy-mods", (err)=>res(err?"ERR "+err.message:"ok"), undefined)); })()`,
  );
const setEnabled = (modId, enable) =>
  c.ev(
    `(() => { const st = window.__vortexLive.store; const pid = st.getState().settings.profiles.activeProfileId; st.dispatch({type:"SET_MOD_ENABLED", payload:{profileId:pid, modId:${JSON.stringify(modId)}, enable:${enable}}}); return pid })()`,
  );
log(
  "A",
  await install([
    "Wayfarer Roads-1.4.2",
    "Gentle Winds-2.0.0",
    "Tavern Songs-1.1.0",
    "Dungeon Lights-1.0.5",
    "Slim Icons-1.3.0",
    "Crisp Water-4.0.0",
    "Soft Shadows-1.2.0",
    "Skyline Core-2.0.0",
    "Skyline Addon-1.1.0",
    "Cozy Interiors-1.0.0",
    "Campfire Audio-1.0.2",
    "Rebalanced Spells-3.2.1",
  ]),
);
await rename();
await setEnabled("Skyline Core-2.0.0", false);
await sleep(1000);
log("deploy 1", await deploy());
await sleep(3000);
await click("Time Machine");
await sleep(2000);
await click("Create a point");
await sleep(2500);
log("B", await install(["Torchlight HD-2.1.0", "Rock Textures-1.0.3"]));
await rename();
await sleep(500);
log("deploy 2", await deploy());
await sleep(3000);
await setEnabled("Skyline Core-2.0.0", true);
await sleep(1000);
log("deploy 3", await deploy());
await sleep(3000);
await click("Plugins");
await sleep(2000);
await click("Sort with LOOT");
await sleep(6000);
await c.ev(
  `window.__vortexLive.store.dispatch({type:"SET_PLUGIN_ENABLED", payload:{pluginName:"RebalancedSpells.esp", enabled:true}})`,
);
await sleep(1500);
await c.ev(
  `window.__vortexLive.store.dispatch({type:"SET_PLUGIN_ENABLED", payload:{pluginName:"SkylineCore.esp", enabled:false}})`,
);
await sleep(2500);
await click("Home");
await sleep(1500);
await c.ev(
  `window.__vortexLive.store.dispatch({type:"SET_USER_LANGUAGE", payload:${JSON.stringify(lang)}})`,
);
await sleep(2500);
log("résumé", await c.ev(`JSON.stringify(window.__vortexLive.summary())`));
c.close();
