import * as esbuild from "esbuild";
import { rm } from "node:fs/promises";

// Vercel compiles api/chat.ts by itself and does not bundle the trip data it
// imports, so the function crashes with ERR_MODULE_NOT_FOUND. Emit one file
// that already contains the directory and the plan.
await esbuild.build({
  entryPoints: ["api/chat.ts"],
  outfile: "api/chat.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  legalComments: "none",
  logLevel: "info",
});

if (process.env.VERCEL) {
  await rm("api/chat.ts");
}
