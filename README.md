# kinetic-typography

> Beat-driven kinetic text animation built with Remotion.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Remotion](https://img.shields.io/badge/Remotion-4.0-blue?style=flat)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)

## Overview

Thirteen words fly through the frame, each with a different motion signature — slam, stretch, drop, letter-scatter, echo, flip, and more. The sequence ends with the Geek Room wordmark splitting apart and snapping back together on the final impact. Every transition is frame-locked to the beat.

**Output:** `1920 × 1080 · 60 fps · 8 s · stereo WAV audio`

## Effect breakdown

| Cue | Motion style |
|-----|-------------|
| 0   | Slam-in from top |
| 1   | Horizontal stretch |
| 2   | Letter drop cascade |
| 3   | Echo / ghost trail |
| 4–10| Mixed: scale punch, blur-in, skew, bounce |
| 11  | 3-D Y-axis spin |
| 12  | Wordmark split + snap |

## Tech stack

- **[Remotion](https://remotion.dev)** v4 — frame-accurate React video
- **React 19** + **TypeScript**
- CSS transform + clip-path for every motion primitive
- Beat-synced timing via `useBeat` context
- Synthesised audio (`scripts/music.ts`) — no external samples

## Getting started

```bash
npm install
npm run studio        # live preview in browser
```

## Render

```bash
bash scripts/render-all.sh
# output → out/kinetic-typography.mp4
```

## Project structure

```
src/
  effects/KineticTypography.tsx   # 13-cue sequence
  components/                     # EffectFrame, Brand, Crt
  lib/                            # beat context, motion easings
  timeline.ts                     # BPM, duration, impact beats
scripts/
  music.ts                        # audio synthesiser
  render-all.sh
```

## License

MIT
