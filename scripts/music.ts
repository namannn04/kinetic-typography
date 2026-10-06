// Synthesizes one 8-second soundtrack per effect: node scripts/music.ts <effect-id> → public/music-<effect-id>.wav
import { mkdirSync, writeFileSync } from "node:fs";
import { BPM, EFFECTS, TOTAL_BEATS } from "../src/timeline.ts";

const ID = process.argv[2];
const FX = EFFECTS.find((e) => e.id === ID);
if (!FX) throw new Error(`unknown effect "${ID}". One of: ${EFFECTS.map((e) => e.id).join(", ")}`);
const SR = 48000;
const SPB = 60 / BPM;
const LEN = Math.round(TOTAL_BEATS * SPB * SR);
const sec = (beat: number) => beat * SPB;
const idx = (beat: number) => Math.round(sec(beat) * SR);
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
const stereo = () => [new Float32Array(LEN), new Float32Array(LEN)];

const dry = stereo(); // drums & fx, not ducked
const music = stereo(); // ducked by the kick
const verbSend = stereo();
const echoSend = stereo();
const kickTimes: number[] = [];

let state = [...ID].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 1234);
const rnd = () => {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const noise = () => rnd() * 2 - 1;

type Opts = { gain?: number; pan?: number; verb?: number; echo?: number; bus?: Float32Array[] };
const play = (beat: number, seconds: number, fn: (t: number, i: number) => number, o: Opts = {}) => {
  const { gain = 1, pan = 0, verb = 0, echo = 0, bus = dry } = o;
  const start = idx(beat);
  const n = Math.round(seconds * SR);
  const gl = Math.cos(((pan + 1) * Math.PI) / 4) * gain;
  const gr = Math.sin(((pan + 1) * Math.PI) / 4) * gain;
  for (let i = 0; i < n; i++) {
    const j = start + i;
    if (j < 0) continue;
    if (j >= LEN) break;
    const v = fn(i / SR, i);
    bus[0][j] += v * gl;
    bus[1][j] += v * gr;
    if (verb) {
      verbSend[0][j] += v * gl * verb;
      verbSend[1][j] += v * gr * verb;
    }
    if (echo) {
      echoSend[0][j] += v * gl * echo;
      echoSend[1][j] += v * gr * echo;
    }
  }
};

/** Zero-delay-feedback state variable filter. */
const filter = () => {
  let a = 0;
  let c = 0;
  return (x: number, cutoff: number, res = 0.1) => {
    const g = Math.tan((Math.PI * Math.min(Math.max(cutoff, 20), SR * 0.45)) / SR);
    const k = 2 - 2 * Math.min(res, 0.98);
    const a1 = 1 / (1 + g * (g + k));
    const v3 = x - c;
    const v1 = a1 * a + g * a1 * v3;
    const v2 = c + g * a1 * a + g * g * a1 * v3;
    a = 2 * v1 - a;
    c = 2 * v2 - c;
    return { lp: v2, bp: v1, hp: x - k * v1 - v2 };
  };
};

const polyblep = (p: number, dt: number) => {
  if (p < dt) {
    const x = p / dt;
    return x + x - x * x - 1;
  }
  if (p > 1 - dt) {
    const x = (p - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
};
const saw = (freq: () => number) => {
  let p = rnd();
  return () => {
    const dt = freq() / SR;
    p += dt;
    if (p >= 1) p -= 1;
    return 2 * p - 1 - polyblep(p, dt);
  };
};

// ───────────── instruments ─────────────

const kick = (beat: number, gain = 1, big = false) => {
  kickTimes.push(sec(beat));
  let ph = 0;
  play(
    beat,
    big ? 1.2 : 0.5,
    (t) => {
      const f = 44 + (big ? 190 : 150) * Math.exp(-t * (big ? 18 : 28));
      ph += (2 * Math.PI * f) / SR;
      const body = Math.sin(ph) * Math.exp(-t * (big ? 3 : 7));
      return Math.tanh(2 * (body + noise() * Math.exp(-t * 500) * 0.4));
    },
    { gain, verb: big ? 0.1 : 0.02 },
  );
};

const clap = (beat: number, gain = 0.45) => {
  const f = filter();
  play(
    beat,
    0.4,
    (t) => {
      const env = [0, 0.009, 0.019, 0.03].reduce((s, o) => s + (t >= o ? Math.exp(-(t - o) * 210) : 0), 0) + (t > 0.03 ? 0.7 * Math.exp(-(t - 0.03) * 14) : 0);
      return f(noise(), 1300, 0.4).bp * env * 2.4;
    },
    { gain, verb: 0.4, pan: 0.05 },
  );
};

const hat = (beat: number, gain = 0.1, open = false, pan = 0) => {
  const f = filter();
  play(beat, open ? 0.35 : 0.06, (t) => f(noise(), 9000, 0.25).hp * Math.exp(-t * (open ? 12 : 80)), { gain, pan, verb: 0.04 });
};

const snare = (beat: number, gain = 0.35) => {
  const f = filter();
  let ph = 0;
  play(
    beat,
    0.25,
    (t) => {
      ph += (2 * Math.PI * (190 + 70 * Math.exp(-t * 45))) / SR;
      return Math.sin(ph) * Math.exp(-t * 25) * 0.5 + f(noise(), 3500, 0.2).bp * Math.exp(-t * 16) * 1.5;
    },
    { gain, verb: 0.25 },
  );
};

const tom = (beat: number, note: number, gain = 0.5, pan = 0) => {
  let ph = 0;
  play(
    beat,
    0.7,
    (t) => {
      ph += (2 * Math.PI * hz(note) * (1 + 0.9 * Math.exp(-t * 18))) / SR;
      return Math.tanh(1.5 * Math.sin(ph)) * Math.exp(-t * 5.5);
    },
    { gain, pan, verb: 0.3 },
  );
};

/** Keyboard click for the boot typing. */
const keyClick = (beat: number, gain = 0.12) => {
  const f = filter();
  const tone = 1800 + rnd() * 1400;
  play(beat, 0.035, (t) => (f(noise(), tone, 0.6).bp * 1.8 + Math.sin(2 * Math.PI * tone * 0.5 * t) * 0.3) * Math.exp(-t * 160), {
    gain,
    pan: rnd() * 0.6 - 0.3,
    verb: 0.05,
  });
};

/** Sine blip with a pitch drop, like a terminal beep. */
const blip = (beat: number, note: number, gain = 0.2, pan = 0) => {
  let ph = 0;
  play(
    beat,
    0.35,
    (t) => {
      ph += (2 * Math.PI * hz(note) * (1 + 0.5 * Math.exp(-t * 60))) / SR;
      return (Math.sin(ph) > 0 ? 0.25 : -0.25) * Math.exp(-t * 18) + Math.sin(ph) * Math.exp(-t * 9);
    },
    { gain, pan, verb: 0.25, echo: 0.2, bus: music },
  );
};

/** 50 Hz mains hum + fizz: the CRT warming up. */
const hum = (from: number, to: number, gain = 0.1) => {
  const f = filter();
  const dur = sec(to - from);
  play(
    from,
    dur,
    (t) => {
      let v = 0;
      for (let h = 1; h <= 9; h += 2) v += Math.sin(2 * Math.PI * 50 * h * t) / h;
      const env = Math.min(1, t / 0.4) * Math.min(1, (dur - t) / 0.05);
      return (f(v, 400, 0.3).lp + noise() * 0.04) * env;
    },
    { gain },
  );
};

const staticNoise = (from: number, to: number, gain = 0.3) => {
  const f = filter();
  const dur = sec(to - from);
  play(
    from,
    dur,
    (t) => {
      const u = t / dur;
      const crackle = rnd() > 0.997 ? noise() * 3 : 0;
      return (f(noise(), 2000 + 6000 * u, 0.1).lp + crackle) * Math.pow(u, 2.5) * (0.7 + 0.3 * Math.sin(t * 2 * Math.PI * 30));
    },
    { gain, verb: 0.1 },
  );
};

const riser = (from: number, to: number, gain = 0.25) => {
  const f = filter();
  const dur = sec(to - from);
  play(from, dur, (t) => f(noise(), 250 * Math.pow(40, t / dur), 0.55).bp * Math.pow(t / dur, 2), { gain, verb: 0.35 });
};

const whoosh = (beat: number, seconds: number, gain = 0.3, panFrom = -0.7, panTo = 0.7) => {
  const f = filter();
  const start = idx(beat);
  const n = Math.round(seconds * SR);
  for (let i = 0; i < n && start + i < LEN; i++) {
    const u = i / n;
    const v = f(noise(), 300 + 3800 * Math.sin(Math.PI * u), 0.5).bp * Math.pow(Math.sin(Math.PI * u), 2) * gain * 2;
    const p = panFrom + (panTo - panFrom) * u;
    dry[0][start + i] += v * Math.cos(((p + 1) * Math.PI) / 4);
    dry[1][start + i] += v * Math.sin(((p + 1) * Math.PI) / 4);
    verbSend[0][start + i] += v * 0.2;
    verbSend[1][start + i] += v * 0.2;
  }
};

const cymbal = (seconds: number) => {
  const f = filter();
  const out = new Float32Array(Math.round(seconds * SR));
  const partials = [263, 397, 452, 611, 727, 1041];
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const metal = partials.reduce((s, p) => s + Math.sign(Math.sin(2 * Math.PI * p * 2.7 * t)), 0) / partials.length;
    out[i] = f(noise() * 0.8 + metal * 0.5, 7000, 0.15).hp * Math.exp(-t * 2.2);
  }
  return out;
};
const crash = (beat: number, gain = 0.25) => {
  const c = cymbal(2.4);
  play(beat, 2.4, (_, i) => c[i], { gain, pan: 0.2, verb: 0.3 });
  play(beat + 0.005, 2.4, (_, i) => c[Math.max(0, i - 110)], { gain: gain * 0.8, pan: -0.3 });
};
const reverseCrash = (endBeat: number, beats: number, gain = 0.2) => {
  const seconds = sec(beats);
  const c = cymbal(seconds);
  play(endBeat - beats, seconds, (_, i) => c[c.length - 1 - i] * Math.pow(i / c.length, 0.6), { gain, verb: 0.2 });
};

const sub = (beat: number, gain = 0.6, seconds = 1.5) => {
  let ph = 0;
  play(
    beat,
    seconds,
    (t) => {
      ph += (2 * Math.PI * (30 + 55 * Math.exp(-t * 3.2))) / SR;
      return Math.sin(ph) * Math.exp(-t * 2);
    },
    { gain },
  );
};
const boom = (beat: number, gain = 0.5) => {
  const f = filter();
  play(beat, 1.8, (t) => f(noise(), 160 + 2600 * Math.exp(-t * 5), 0.1).lp * Math.exp(-t * 2.8), { gain, verb: 0.6 });
};
const impact = (beat: number, s = 1) => {
  kick(beat, s, true);
  sub(beat, 0.55 * s);
  boom(beat, 0.5 * s);
  crash(beat, 0.28 * s);
};

/** Short glitch zap: square wave with a fast random pitch jump. */
const zap = (beat: number, gain = 0.12, pan = 0) => {
  const f0 = 400 + rnd() * 2400;
  const f1 = 80 + rnd() * 400;
  let ph = 0;
  play(
    beat,
    0.09,
    (t) => {
      ph += (2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t * 70))) / SR;
      return Math.sign(Math.sin(ph)) * Math.exp(-t * 35);
    },
    { gain, pan, verb: 0.1 },
  );
};

/** The CRT switching off: falling sine + crackle. */
const powerOff = (beat: number, gain = 0.3) => {
  let ph = 0;
  play(
    beat,
    0.7,
    (t) => {
      ph += (2 * Math.PI * (60 + 3200 * Math.exp(-t * 9))) / SR;
      return Math.sin(ph) * Math.exp(-t * 4) + noise() * Math.exp(-t * 40) * 0.5;
    },
    { gain, verb: 0.4, echo: 0.2 },
  );
};

/** 303-ish resonant saw bass. */
const acid = (beat: number, beats: number, note: number, accent = false, gain = 0.2) => {
  const f = filter();
  const osc = saw(() => hz(note));
  const dur = sec(beats);
  play(
    beat,
    dur + 0.01,
    (t) => {
      const cutoff = 220 + (accent ? 3400 : 1500) * Math.exp(-t * (accent ? 9 : 16));
      const env = Math.min(1, t / 0.003) * Math.min(1, Math.max(0, (dur - t) / 0.01));
      return Math.tanh(1.8 * f(osc(), cutoff, accent ? 0.88 : 0.75).lp) * env;
    },
    { gain: accent ? gain * 1.25 : gain, bus: music, echo: accent ? 0.06 : 0 },
  );
};

/** FM bell. */
const bell = (beat: number, note: number, gain = 0.12, pan = 0) => {
  const fr = hz(note);
  play(
    beat,
    1.4,
    (t) => {
      const mod = Math.sin(2 * Math.PI * fr * 3.5 * t) * 2.2 * Math.exp(-t * 4);
      return Math.sin(2 * Math.PI * fr * t + mod) * Math.exp(-t * 3.2);
    },
    { gain, pan, verb: 0.35, echo: 0.3, bus: music },
  );
};

/** Pure oscilloscope tones: the harmonic the scope is drawing. */
const tone = (beat: number, beats: number, freqs: number[], gain = 0.08) => {
  const dur = sec(beats);
  freqs.forEach((fr, n) => {
    play(
      beat,
      dur,
      (t) => Math.sin(2 * Math.PI * fr * t + 0.002 * Math.sin(2 * Math.PI * 5 * t)) * Math.min(1, t / 0.01) * Math.min(1, (dur - t) / 0.03),
      { gain: gain / (1 + n * 0.3), pan: n ? 0.35 : -0.15, verb: 0.3, echo: 0.15, bus: music },
    );
  });
};

const pad = (beat: number, beats: number, notes: number[], gain = 0.04, cutoff: (u: number) => number = () => 1200, verb = 0.5) => {
  const dur = sec(beats);
  notes.forEach((note, n) => {
    [-0.6, 0, 0.6].forEach((pan, d) => {
      const osc = saw(() => hz(note) * (1 + (d - 1) * 0.005));
      const f = filter();
      play(
        beat,
        dur + 0.5,
        (t) => f(osc(), cutoff(Math.min(1, t / dur)), 0.15).lp * Math.min(1, t / 0.15) * Math.min(1, Math.max(0, (dur + 0.5 - t) / 0.5)),
        { gain: gain / (1 + n * 0.12), pan, verb, bus: music },
      );
    });
  });
};

const stab = (beat: number, notes: number[], gain = 0.06) => {
  notes.forEach((note) => {
    for (let d = 0; d < 5; d++) {
      const osc = saw(() => hz(note) * (1 + (d - 2) * 0.007));
      const f = filter();
      play(beat, 1.8, (t) => f(osc(), 400 + 6000 * Math.exp(-t * 4), 0.2).lp * Math.exp(-t * 2), { gain, pan: (d - 2) * 0.35, verb: 0.6 });
    }
  });
};

/** Message-notification pop: short sine with an upward chirp. */
const pop = (beat: number, note: number, gain = 0.18, pan = 0) => {
  let ph = 0;
  play(
    beat,
    0.2,
    (t) => {
      ph += (2 * Math.PI * hz(note) * (1 - 0.35 * Math.exp(-t * 90))) / SR;
      return Math.sin(ph) * Math.exp(-t * 22);
    },
    { gain, pan, verb: 0.2, bus: music },
  );
};

// ───────────── harmony: A minor, Am – F – C – G (one chord per bar) ─────────────

const CH: Record<string, { root: number; notes: number[]; arp: number[] }> = {
  Am: { root: 33, notes: [57, 60, 64, 67], arp: [69, 72, 76, 79, 81, 79, 76, 72] },
  F: { root: 29, notes: [53, 57, 60, 64], arp: [65, 69, 72, 76, 77, 76, 72, 69] },
  C: { root: 36, notes: [55, 60, 64, 67], arp: [67, 72, 76, 79, 84, 79, 76, 72] },
  G: { root: 31, notes: [55, 59, 62, 67], arp: [67, 71, 74, 79, 83, 79, 74, 71] },
};
const PROG = ["Am", "F", "C", "G"];
const chordAt = (beat: number) => PROG[Math.floor(beat / 4) % 4];
const BASS = [0, 12, 0, 7, 0, 12, 10, 7];

const groove = (from: number, to: number, o: { bass?: boolean; clapOn?: boolean; open?: boolean; skipKicks?: number[]; kickGain?: number } = {}) => {
  for (let b = from; b < to; b++) {
    if (!o.skipKicks?.includes(b)) kick(b, o.kickGain ?? 0.95);
    if (o.clapOn !== false && b % 2 === 1) clap(b);
    hat(b + 0.5, 0.12, !!o.open, 0.2);
    hat(b + 0.25, 0.04, false, -0.35);
    hat(b + 0.75, 0.04, false, 0.35);
    if (o.bass) {
      const root = CH[chordAt(b)].root;
      for (let s = 0; s < 2; s++) acid(b + s * 0.5, 0.42, root + BASS[(b * 2 + s) % 8], s === 1, 0.15);
    }
  }
};
const arp = (from: number, to: number, gain = 0.045, octave = 0) => {
  let s = 0;
  for (let b = from; b < to - 0.01; b += 0.25, s++) bell(b, CH[chordAt(b)].arp[s % 8] + octave, gain, s % 2 ? 0.45 : -0.45);
};
const pads = (from: number, to: number, gain = 0.028, open = 1400) => {
  for (let b = from; b < to; b += 4) pad(b, Math.min(4, to - b), CH[chordAt(b)].notes, gain, (u) => open * (0.6 + 0.4 * u));
};
const roll = (from: number, to: number) => {
  for (let b = from; b < to - 0.001; ) {
    const u = (b - from) / (to - from);
    snare(b, 0.1 + 0.3 * u);
    b += u < 0.4 ? 0.25 : u < 0.75 ? 0.125 : 0.0625;
  }
};
const tick = (beat: number, gain = 0.08, freq = 2600, pan = 0) =>
  play(beat, 0.04, (t) => Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 140), { gain, pan, verb: 0.1 });

// ───────────── common bed ─────────────

const impacts = [...FX.impacts] as number[];
for (const at of impacts) impact(at, at === 0 ? 0.7 : 0.9);
pads(0, 16, 0.026, 1300);
groove(4, 14, { bass: true, skipKicks: impacts });
arp(8, 14, 0.035, 12);
riser(2.5, 4, 0.22);
reverseCrash(4, 1, 0.2);
stab(14, CH.Am.notes.map((n) => n + 12), 0.045);
pad(14, 2, [57, 60, 64, 67, 71], 0.03, (u) => 1800 - 800 * u, 0.7);
bell(14.5, 81, 0.1);

// ───────────── signature sounds per effect ─────────────

const sig: Record<string, () => void> = {
  mosaic: () => {
    for (let k = 0; k < 40; k++) tick(k * 0.045, 0.05, 1800 + k * 50, -0.8 + (k / 40) * 1.6);
    for (let s = 4; s < 8; s++) pop(s * 0.5, CH.Am.arp[s % 8] + 12, 0.1, s % 2 ? 0.4 : -0.4);
    for (let k = 0; k < 30; k++) tick(4 + k * 0.06, 0.06, 2200 + k * 40, -0.9 + (k / 30) * 1.8);
    for (let at = 6; at < 12; at++) blip(at, 88, 0.06);
    whoosh(13.2, sec(0.8), 0.35, 0.6, -0.6);
  },
  "kinetic-typography": () => {
    [1, 2, 2.5, 3.5, 4, 5.5, 6, 7, 10, 11, 11.5].forEach((at, i) => {
      kick(at, 0.7);
      whoosh(at - 0.12, 0.16, 0.25, i % 2 ? 0.7 : -0.7, 0);
    });
    for (let k = 0; k < 40; k++) tick(8 + 1.3 * (1 - Math.pow(1 - k / 40, 1 / 2.4)), 0.05, 2000 + k * 40);
    stab(12, CH.C.notes.map((n) => n + 12), 0.04);
  },
  glitch: () => {
    for (let at = 0; at < 14; at++) zap(at, 0.12, at % 2 ? 0.5 : -0.5);
    for (let at = 8; at < 12; at += 0.25) zap(at, 0.06, Math.sin(at * 7));
    staticNoise(3.4, 4, 0.25);
    staticNoise(7.4, 8, 0.25);
    blip(14.2, 93, 0.14);
  },
  particles: () => {
    play(0, sec(4), (t) => Math.sin(2 * Math.PI * (80 + 60 * Math.sin(t * 2)) * t) * Math.min(1, t), { gain: 0.06, verb: 0.4 });
    whoosh(2.4, sec(1.6), 0.4, -0.6, 0.6);
    riser(6.5, 8, 0.3);
    boom(8, 0.7);
    whoosh(10, sec(1.8), 0.4, 0.6, -0.6);
    for (let k = 0; k < 20; k++) tick(12 + k * 0.1, 0.04, 3000 + Math.sin(k) * 800, Math.sin(k * 2));
  },
  "liquid-morph": () => {
    for (let k = 0; k < 24; k++) pop(k * 0.33, 64 + ((k * 5) % 17), 0.09, Math.sin(k));
    play(4, sec(4), (t) => Math.sin(2 * Math.PI * (55 + 8 * Math.sin(t * 6)) * t) * 0.8, { gain: 0.12, verb: 0.3 });
    for (let i = 0; i < 9; i++) pop(8.6 + i * 0.12, 72 + i, 0.12, -0.6 + i * 0.15);
    whoosh(12, sec(1.5), 0.3, -0.3, 0.3);
  },
  halftone: () => {
    for (let k = 0; k < 16; k++) tick(k * 0.25, 0.04, 1500 + (k % 4) * 300);
    whoosh(3.8, sec(2.2), 0.35, -0.9, 0.9);
    for (let at = 6; at < 12; at++) bell(at, CH[chordAt(at)].arp[4] + 12, 0.08);
    riser(13, 14, 0.25);
  },
  "slit-scan": () => {
    for (let k = 0; k < 18; k++) whoosh(k * 0.05, 0.25, 0.08, k % 2 ? 0.9 : -0.9, 0);
    for (let at = 4; at < 8; at += 0.5) whoosh(at, 0.3, 0.18, Math.sin(at * 3), -Math.sin(at * 3));
    whoosh(8, sec(4), 0.3, -0.8, 0.8);
    whoosh(12, sec(0.8), 0.35, 0.8, -0.8);
  },
  ascii: () => {
    for (let k = 0; k < 60; k++) keyClick(k * 0.05 + Math.sin(k) * 0.01, 0.06);
    for (let k = 0; k < 24; k++) blip(3 + k * 0.125, 88 + (k % 5) * 2, 0.03, Math.sin(k));
    for (let k = 0; k < 16; k++) keyClick(12 + k * 0.08, 0.05);
    for (let k = 0; k < 24; k++) keyClick(14 + k * 0.042, 0.1);
  },
  "3d-flip": () => {
    [3, 6, 9, 12].forEach((at) => {
      whoosh(at, sec(0.9), 0.35, -0.8, 0.8);
      for (let k = 0; k < 16; k++) tick(at + k * 0.05, 0.05, 1800 + k * 70, -0.8 + (k / 16) * 1.6);
    });
    for (let k = 0; k < 12; k++) tick(k * 0.08, 0.05, 1200 + k * 100);
  },
  "infinite-zoom": () => {
    // Shepard-style rising tone that matches the endless zoom
    for (let v = 0; v < 4; v++)
      play(0, sec(14.5), (t) => {
        const u = ((t / sec(14.5)) * 1.5 + v / 4) % 1;
        const f = 110 * Math.pow(2, u * 4);
        return Math.sin(2 * Math.PI * f * t) * Math.sin(Math.PI * u) * 0.25;
      }, { gain: 0.08, verb: 0.3 });
    riser(10, 14, 0.32);
    roll(13, 14);
  },
};
sig[ID]();

// ───────────── mix ─────────────

const duck = new Float32Array(LEN).fill(1);
for (const time of kickTimes) {
  const s = Math.round(time * SR);
  const span = Math.round(0.24 * SR);
  for (let i = 0; i < span && s + i < LEN; i++) duck[s + i] = Math.min(duck[s + i], 0.2 + 0.8 * Math.pow(i / span, 1.5));
}

// ping-pong dotted-eighth echo
const echoDelay = Math.round(sec(0.75) * SR);
const echoTone = [filter(), filter()];
const echo = stereo();
for (let i = 0; i < LEN; i++) {
  const l = i >= echoDelay ? echo[1][i - echoDelay] : 0;
  const r = i >= echoDelay ? echo[0][i - echoDelay] : 0;
  echo[0][i] = echoSend[0][i] + echoTone[0](l * 0.45, 3200).lp;
  echo[1][i] = echoSend[1][i] + echoTone[1](r * 0.45, 3200).lp;
}

// Schroeder/Freeverb-style reverb
const reverb = (input: Float32Array, spread: number) => {
  const sc = SR / 44100;
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * sc)), i: 0, z: 0 }));
  const aps = [556, 441, 341, 225].map((d) => ({ buf: new Float32Array(Math.round((d + spread) * sc)), i: 0 }));
  const out = new Float32Array(LEN);
  for (let n = 0; n < LEN; n++) {
    const x = input[n] * 0.015;
    let y = 0;
    for (const c of combs) {
      const o = c.buf[c.i];
      c.z = o * 0.7 + c.z * 0.3;
      c.buf[c.i] = x + c.z * 0.87;
      c.i = (c.i + 1) % c.buf.length;
      y += o;
    }
    for (const a of aps) {
      const o = a.buf[a.i];
      a.buf[a.i] = y + o * 0.5;
      a.i = (a.i + 1) % a.buf.length;
      y = o - y;
    }
    out[n] = y;
  }
  return out;
};
const verbMono = new Float32Array(LEN);
for (let i = 0; i < LEN; i++) verbMono[i] = verbSend[0][i] + verbSend[1][i];
const wet = [reverb(verbMono, 0), reverb(verbMono, 23)];

const master = stereo();
for (let ch = 0; ch < 2; ch++) {
  for (let i = 0; i < LEN; i++) master[ch][i] = dry[ch][i] + music[ch][i] * duck[i] + wet[ch][i] * 2.4 + echo[ch][i] * 0.5;
}

// ───────────── write ─────────────

let peak = 0;
for (const ch of master) for (let i = 0; i < LEN; i++) {
  ch[i] = Math.tanh(ch[i] * 1.1);
  peak = Math.max(peak, Math.abs(ch[i]));
}
const norm = 0.94 / peak;
const fadeOut = Math.round(0.02 * SR);
const buf = Buffer.alloc(44 + LEN * 4);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + LEN * 4, 4);
buf.write("WAVEfmt ", 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(LEN * 4, 40);
for (let i = 0; i < LEN; i++) {
  const edge = Math.min(1, (LEN - 1 - i) / fadeOut);
  for (let ch = 0; ch < 2; ch++) {
    const v = Math.max(-1, Math.min(1, master[ch][i] * norm * edge));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 4 + ch * 2);
  }
}
mkdirSync(new URL("../public/", import.meta.url), { recursive: true });
writeFileSync(new URL(`../public/music-${ID}.wav`, import.meta.url), buf);
console.log(`wrote public/music-${ID}.wav — ${(LEN / SR).toFixed(2)}s, peak ${peak.toFixed(3)}`);
