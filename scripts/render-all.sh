#!/usr/bin/env bash
set -e
node scripts/music.ts "kinetic-typography"
npx remotion render src/index.ts "kinetic-typography" "out/kinetic-typography.mp4" --log=error
echo "Done → out/kinetic-typography.mp4"
