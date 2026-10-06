import { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import { C, fonts, fontsReady } from "../theme";
import { HEIGHT, WIDTH } from "../timeline";
import { LEFT, RIGHT, SLASH } from "../components/Logo";

export type BrandOpts = { cx?: number; logoY?: number; size?: number; text?: string | null; textY?: number; textSize?: number; mono?: boolean; tagline?: string | null };

/** Draw the Geek Room mark (+ optional wordmark) onto a 2D canvas. */
export const drawBrand = (ctx: CanvasRenderingContext2D, o: BrandOpts = {}) => {
  const { cx = WIDTH / 2, logoY = 380, size = 400, text = "GEEK ROOM", textY = 790, textSize = 180, mono = false, tagline = null } = o;
  if (size > 0) {
    ctx.save();
    const s = size / 440;
    ctx.translate(cx - size / 2, logoY - size / 2);
    ctx.scale(s, s);
    ctx.translate(-16, 26);
    ctx.lineWidth = 20;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = mono ? "#fff" : C.teal;
    ctx.stroke(new Path2D(LEFT));
    ctx.stroke(new Path2D(RIGHT));
    ctx.fillStyle = mono ? "#fff" : C.orange;
    ctx.fill(new Path2D(SLASH));
    ctx.fillStyle = mono ? "#fff" : C.paper;
    for (const ex of [158.5, 310.5]) {
      ctx.beginPath();
      ctx.arc(ex, 185, 27.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  if (text) {
    ctx.font = `900 ${textSize}px "${fonts.display}"`;
    ctx.fillStyle = mono ? "#fff" : C.paper;
    ctx.fillText(text, cx, textY);
  }
  if (tagline) {
    ctx.font = `700 ${Math.round(textSize * 0.28)}px "${fonts.mono}"`;
    ctx.fillStyle = mono ? "#fff" : C.teal;
    ctx.fillText(tagline, cx, textY + textSize * 0.5);
  }
};

const cache = new Map<string, ImageData>();

/** Render something to an offscreen canvas once (after fonts load) and return its pixels. */
export const useMask = (key: string, draw: (ctx: CanvasRenderingContext2D) => void, w = WIDTH, h = HEIGHT) => {
  const [img, setImg] = useState<ImageData | null>(() => cache.get(key) ?? null);
  const [handle] = useState(() => (cache.has(key) ? null : delayRender(`mask ${key}`)));
  useEffect(() => {
    if (img) return;
    fontsReady.then(() => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      draw(ctx);
      const data = ctx.getImageData(0, 0, w, h);
      cache.set(key, data);
      setImg(data);
      if (handle !== null) continueRender(handle);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return img;
};

export const px = (img: ImageData, x: number, y: number) => {
  const xi = Math.max(0, Math.min(img.width - 1, Math.round(x)));
  const yi = Math.max(0, Math.min(img.height - 1, Math.round(y)));
  const i = (yi * img.width + xi) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]] as const;
};

/** Points where the mask is opaque, on a `step` grid. */
export const samplePoints = (img: ImageData, step: number, alphaMin = 128) => {
  const pts: { x: number; y: number; r: number; g: number; b: number }[] = [];
  for (let y = 0; y < img.height; y += step)
    for (let x = 0; x < img.width; x += step) {
      const [r, g, b, a] = px(img, x, y);
      if (a >= alphaMin) pts.push({ x, y, r, g, b });
    }
  return pts;
};
