import { useLayoutEffect, useRef } from "react";
import { useCurrentFrame } from "remotion";

/** Analog TV snow. Low-res canvas scaled up with hard pixels, plus rolling brightness bars. */
export const Static = ({ opacity = 1, seed = 0 }: { opacity?: number; seed?: number }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas || opacity <= 0) return;
    const ctx = canvas.getContext("2d")!;
    const { width: w, height: h } = canvas;
    const img = ctx.createImageData(w, h);
    let s = (frame * 2654435761 + seed * 97531) >>> 0;
    for (let y = 0; y < h; y++) {
      const roll = 0.7 + 0.3 * Math.sin(y * 0.06 + frame * 0.55) + (Math.sin(y * 0.013 - frame * 0.21) > 0.93 ? 0.4 : 0);
      for (let x = 0; x < w; x++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        const v = Math.min(255, (s >>> 24) * roll);
        const i = (y * w + x) * 4;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = Math.min(255, v * 1.08);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [frame, seed, opacity]);
  if (opacity <= 0) return null;
  return (
    <canvas
      ref={ref}
      width={480}
      height={270}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", imageRendering: "pixelated", opacity }}
    />
  );
};
