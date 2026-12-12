import * as esbuild from "esbuild";

// Vercel compiles api/chat.ts on its own and does not follow extensionless
// TypeScript imports. Bundle the handler and the trip data into one JS file
// that the function can import by its .js path.
await esbuild.build({
  entryPoints: ["src/server/handler.ts"],
  outfile: "server/trip.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  legalComments: "none",
  logLevel: "info",
});
