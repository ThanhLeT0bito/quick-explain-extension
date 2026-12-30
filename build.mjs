import { build } from "esbuild";
import { cp, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await cp("static", "dist", { recursive: true });
const common = {
  outdir: "dist",
  bundle: true,
  platform: "browser",
  target: "chrome138",
  charset: "utf8",
  logLevel: "warning",
};
await build({
  ...common,
  format: "iife",
  // Mostly the Claude SDK; a third of the size makes the service worker start faster.
  minify: true,
  entryPoints: {
    background: "src/background/index.ts",
    offscreen: "src/offscreen/index.ts",
    content: "src/content/index.ts",
  },
});
// These two use top-level await, so they are loaded as modules.
await build({
  ...common,
  format: "esm",
  entryPoints: { options: "src/options/index.ts", toolbar: "src/toolbar/index.ts" },
});
console.log("Built dist/");
