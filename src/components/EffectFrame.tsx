import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { C, fonts } from "../theme";
import { EFFECTS, FRAMES_PER_BEAT, TOTAL_BEATS, effectById } from "../timeline";
import { ease, progress, pulse } from "../lib/motion";
import { Crt } from "./Crt";

/** Shared wrapper: impact punch, a small label, CRT finish and the clip's own soundtrack. */
export const EffectFrame = ({ id, children, bg = C.ink, label = "light" }: { id: string; children: React.ReactNode; bg?: string; label?: "light" | "dark" }) => {
  const frame = useCurrentFrame();
  const b = frame / FRAMES_PER_BEAT;
  const fx = effectById(id);
  const hit = (fx.impacts as readonly number[]).reduce((m: number, at) => Math.max(m, pulse(b, at, 0.16)), 0);
  const n = EFFECTS.findIndex((e) => e.id === id) + 1;
  const intro = ease.outExpo(progress(b, 0.2, 0.9));
  const fade = ease.inCubic(progress(b, 15.6, 16));
  const color = label === "dark" ? C.ink : C.paper;
  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.035 * hit})`, opacity: 1 - fade }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ pointerEvents: "none", opacity: intro * (1 - fade) }}>
        <div style={{ position: "absolute", left: 56, top: 44, fontFamily: fonts.mono, fontSize: 16, letterSpacing: "0.18em", color, whiteSpace: "pre" }}>
          <span style={{ fontWeight: 700 }}>GEEK ROOM</span>
          <span style={{ opacity: 0.55 }}>{`  //  EFFECT ${String(n).padStart(2, "0")}`}</span>
        </div>
        <div style={{ position: "absolute", right: 56, top: 44, fontFamily: fonts.mono, fontSize: 16, letterSpacing: "0.18em", color, fontWeight: 700 }}>
          <span style={{ color: C.orange }}>■ </span>
          {fx.title}
        </div>
        <div style={{ position: "absolute", left: 56, right: 56, bottom: 44, height: 2, background: color, opacity: 0.15 }} />
        <div style={{ position: "absolute", left: 56, bottom: 44, height: 2, width: (1920 - 112) * (b / TOTAL_BEATS), background: C.orange }} />
      </AbsoluteFill>
      <Crt />
      <Audio src={staticFile(`music-${id}.wav`)} />
    </AbsoluteFill>
  );
};
