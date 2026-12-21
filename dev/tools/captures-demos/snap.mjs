import fs from "node:fs";

import { connect } from "./lib.mjs";
const c = await connect();
if (process.argv[3]) console.log(await c.ev(process.argv[3]));
const r = await c.send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync(process.argv[2], Buffer.from(r.result.data, "base64"));
c.close();
