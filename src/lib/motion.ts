export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0→1 as t goes from start to end, clamped. */
export const progress = (t: number, start: number, end: number) => clamp((t - start) / (end - start));
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const ease = {
  inQuad: (t: number) => t * t,
  outQuad: (t: number) => 1 - (1 - t) * (1 - t),
  inCubic: (t: number) => t * t * t,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inExpo: (t: number) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  outExpo: (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t: number, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  inBack: (t: number, s = 1.70158) => (s + 1) * t * t * t - s * t * t,
};

/** Exponential decay that starts at `at` (in beats). */
export const pulse = (beat: number, at: number, decay = 0.3) => (beat < at ? 0 : Math.exp(-(beat - at) / decay));

export const hash = (n: number) => {
  const s = Math.sin(n * 91.345 + 47.853) * 24634.6345;
  return s - Math.floor(s);
};

/** mulberry32 seeded PRNG */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const rgb = (hex: string) => {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};
export const mix = (a: string, b: string, t: number, alpha = 1) => {
  const x = rgb(a);
  const y = rgb(b);
  const k = clamp(t);
  return `rgba(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(",")},${alpha})`;
};
export const withAlpha = (hex: string, alpha: number) => mix(hex, hex, 0, alpha);

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+/<>";
/** Text that decodes from random glyphs, left to right. `age` in frames. */
export const scramble = (text: string, age: number, frame: number, perChar = 1) =>
  text
    .split("")
    .map((ch, i) => {
      if (ch === " " || ch === "·") return ch;
      if (age >= i * perChar + 7) return ch;
      if (age < i * perChar * 0.5) return " ";
      return GLYPHS[Math.floor(hash(frame * 7.13 + i * 3.71) * GLYPHS.length)];
    })
    .join("");
