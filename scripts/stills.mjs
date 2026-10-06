// PNG stills for quick checks: node scripts/stills.mjs <effect-id>:<beat>,<beat> [<effect-id>:<beats> ...]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";

const FRAMES_PER_BEAT = 30;
const serveUrl = await bundle({ entryPoint: new URL("../src/index.ts", import.meta.url).pathname });
mkdirSync("out/stills", { recursive: true });
for (const arg of process.argv.slice(2)) {
  const [id, list] = arg.split(":");
  const composition = await selectComposition({ serveUrl, id });
  for (const beat of list.split(",").map(Number)) {
    const frame = Math.min(composition.durationInFrames - 1, Math.round(beat * FRAMES_PER_BEAT));
    await renderStill({ serveUrl, composition, frame, output: `out/stills/${id}-${beat.toFixed(1)}.png`, scale: 0.5 });
  }
}
console.log("done");
