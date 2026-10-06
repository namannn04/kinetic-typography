// Shared timing for every effect clip + the effect registry metadata.
// Imported by scenes AND scripts/music.ts — keep it free of React imports.

export const FPS = 60;
export const BPM = 120;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const TOTAL_BEATS = 16;
export const SECONDS_PER_BEAT = 60 / BPM;
export const FRAMES_PER_BEAT = FPS * SECONDS_PER_BEAT;
export const DURATION_IN_FRAMES = Math.round(TOTAL_BEATS * FRAMES_PER_BEAT);

/** id = composition id = output file name (out/<id>.mp4). */
export const EFFECTS = [
  { id: "mosaic", title: "MOSAIC", impacts: [4, 12] },
  { id: "kinetic-typography", title: "KINETIC TYPOGRAPHY", impacts: [0, 8, 12, 14] },
  { id: "glitch", title: "GLITCH", impacts: [4, 8, 14] },
  { id: "particles", title: "PARTICLES", impacts: [4, 8, 12] },
  { id: "liquid-morph", title: "LIQUID MORPH", impacts: [8, 12] },
  { id: "halftone", title: "HALFTONE", impacts: [4, 14] },
  { id: "slit-scan", title: "SLIT-SCAN", impacts: [4, 8, 14] },
  { id: "ascii", title: "ASCII", impacts: [6, 12] },
  { id: "3d-flip", title: "3D FLIP", impacts: [3, 6, 9, 12] },
  { id: "infinite-zoom", title: "INFINITE ZOOM", impacts: [8, 14] },
] as const;
export type EffectId = (typeof EFFECTS)[number]["id"];
export const effectById = (id: string) => EFFECTS.find((e) => e.id === id)!;
