import { resolve } from "node:path";
import { build } from "rolldown";

const root = resolve(import.meta.dirname, "..");

// Turbopack compiles workers but not audio worklets, and the security policy
// blocks blob scripts, so the tape worklet is bundled into a plain file the
// app serves from public/.
const buildWorklet = async () => {
  await build({
    input: resolve(root, "workers/tape.worklet.ts"),
    platform: "browser",
    resolve: { alias: { "@": root } },
    output: {
      file: resolve(root, "public/worklets/tape.js"),
      format: "esm",
      minify: true,
    },
  });
};

await buildWorklet();
