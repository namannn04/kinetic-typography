# geekroom-effects

Ten 8-second motion-effect clips in Geek Room branding. Each clip is its own Remotion composition with its own synthesized, beat-synced soundtrack (120 BPM, A minor). Each output file is named after its effect.

| File | Effect | What happens |
|---|---|---|
| `out/mosaic.mp4` | Mosaic | ~5,000 tiles flip in from the centre, shuffle colours, settle into the logo, ripple on the beat, round off into dots and fly away |
| `out/kinetic-typography.mp4` | Kinetic typography | 13 word cues (slam, stretch, drop, slide, letter-scatter, zoom, echo, counter, 3D spin, stack, split) |
| `out/glitch.mp4` | Glitch | VHS tearing + RGB split, datamosh strips and blocks, corrupted text, then "signal restored" |
| `out/particles.mp4` | Particles | 9,000 particles: galaxy, then logo, then explosion, then wordmark |
| `out/liquid-morph.mp4` | Liquid morph | Gooey metaballs merge, drip into letters, and melt into the crisp mark |
| `out/halftone.mp4` | Halftone | Noise dots, a scanning reveal, beat ripples, moiré rotation and op-art bands |
| `out/slit-scan.mp4` | Slit-scan | 36 strips: assemble, sine wave, time-displacement smear, shear |
| `out/ascii.mp4` | ASCII | Matrix rain locks into an ASCII-art logo, ripples, turns binary, then a typed prompt |
| `out/3d-flip.mp4` | 3D flip | A 40-panel grid flips through 5 pages in 4 wave patterns |
| `out/infinite-zoom.mp4` | Infinite zoom | 12 nested levels with a Shepard-tone soundtrack, landing on the logo |

## Commands

```bash
npm run studio                      # preview / scrub any effect
bash scripts/render-all.sh          # render all ten → out/<effect>.mp4
bash scripts/render-all.sh glitch   # render just one (or several) by id
node scripts/stills.mjs glitch:2,9  # PNG stills at given beats
```

## Layout

- `src/timeline.ts` holds timing and the effect registry (id = composition = file name).
- `src/effects/*.tsx` has one file per effect.
- `src/lib/mask.ts` draws the logo and wordmark to an offscreen canvas. The effects sample it.
- `scripts/music.ts <id>` writes `public/music-<id>.wav`, a shared groove plus that effect's signature sounds.
