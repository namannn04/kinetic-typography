import { AbsoluteFill } from "remotion";
import { C, fonts } from "../theme";
import { useBeat } from "../lib/beat";
import { clamp, ease, lerp, progress, pulse } from "../lib/motion";
import { EffectFrame } from "../components/EffectFrame";
import { Mark } from "../components/Brand";

type Style = "slam" | "stretch" | "drop" | "slideL" | "letters" | "zoom" | "echo" | "count" | "spin" | "stack" | "split";
type Cue = { at: number; text: string; style: Style; bg: string; fg: string; size?: number };

const CUES: Cue[] = [
  { at: 0, text: "HEY", style: "slam", bg: C.ink, fg: C.paper },
  { at: 1, text: "BUILDERS", style: "stretch", bg: C.orange, fg: C.ink },
  { at: 2, text: "WE", style: "drop", bg: C.ink, fg: C.teal },
  { at: 2.5, text: "LEARN", style: "slideL", bg: C.ink, fg: C.paper },
  { at: 3.5, text: "WE", style: "drop", bg: C.teal, fg: C.ink },
  { at: 4, text: "CONNECT", style: "letters", bg: C.teal, fg: C.ink },
  { at: 5.5, text: "WE", style: "drop", bg: C.ink, fg: C.orange },
  { at: 6, text: "GROW", style: "zoom", bg: C.ink, fg: C.paper },
  { at: 7, text: "TOGETHER", style: "echo", bg: C.paper, fg: C.ink },
  { at: 8, text: "150,000+", style: "count", bg: C.orange, fg: C.ink },
  { at: 10, text: "BUILDERS", style: "spin", bg: C.ink, fg: C.paper },
  { at: 11, text: "ONE ROOM", style: "stack", bg: C.teal, fg: C.ink },
  { at: 12, text: "GEEK ROOM", style: "split", bg: C.ink, fg: C.paper },
];

const Word = ({ cue, b }: { cue: Cue; b: number }) => {
  const t = b - cue.at;
  const size = cue.size ?? Math.min(360, 1700 / (cue.text.length * 0.72));
  const base: React.CSSProperties = { fontFamily: fonts.display, fontWeight: 900, fontSize: size, lineHeight: 0.9, color: cue.fg, whiteSpace: "pre", letterSpacing: "-0.02em" };
  const e = (d: number, delay = 0) => ease.outExpo(progress(t, delay, delay + d));
  switch (cue.style) {
    case "slam":
      return <div style={{ ...base, transform: `scale(${lerp(4, 1, ease.outBack(clamp(t / 0.25), 1.2))})`, opacity: clamp(t * 8) }}>{cue.text}</div>;
    case "stretch":
      return <div style={{ ...base, transform: `scaleY(${lerp(0.05, 1, e(0.4))}) scaleX(${lerp(1.6, 1, e(0.4))})` }}>{cue.text}</div>;
    case "drop":
      return <div style={{ ...base, fontSize: 420, transform: `translateY(${(1 - ease.outBack(clamp(t / 0.3), 2)) * -700}px)` }}>{cue.text}</div>;
    case "slideL":
      return <div style={{ ...base, transform: `translateX(${(1 - e(0.35)) * 1600}px) skewX(${(1 - e(0.5)) * -30}deg)` }}>{cue.text}</div>;
    case "letters":
      return (
        <div style={base}>
          {cue.text.split("").map((ch, i) => {
            const k = ease.outBack(clamp((t - i * 0.06) / 0.35), 2.2);
            return <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - k) * (i % 2 ? 300 : -300)}px) rotate(${(1 - k) * (i % 2 ? 40 : -40)}deg)`, opacity: k > 0 ? 1 : 0 }}>{ch}</span>;
          })}
        </div>
      );
    case "zoom":
      return <div style={{ ...base, fontSize: 420, transform: `scale(${lerp(0.2, 1.15, ease.outCubic(clamp(t)))})`, letterSpacing: `${lerp(0.6, -0.02, e(0.5))}em` }}>{cue.text}</div>;
    case "echo":
      return (
        <div style={{ position: "relative" }}>
          {[4, 3, 2, 1].map((k) => (
            <div key={k} style={{ ...base, position: "absolute", left: 0, top: 0, color: "transparent", WebkitTextStroke: `2px ${k % 2 ? C.orange : C.teal}`, transform: `translate(${k * 22 * e(0.5)}px, ${k * 22 * e(0.5)}px)`, opacity: 1 - k * 0.18 }}>
              {cue.text}
            </div>
          ))}
          <div style={{ ...base, position: "relative", transform: `translateY(${(1 - e(0.3)) * 80}px)` }}>{cue.text}</div>
        </div>
      );
    case "count": {
      const v = Math.round(150000 * ease.outExpo(clamp(t / 1.3)));
      return (
        <div style={{ textAlign: "center" }}>
          <div style={{ ...base, fontSize: 300, transform: `scale(${1 + 0.06 * pulse(t, 1.3, 0.2)})` }}>{v.toLocaleString("en-US")}{t >= 1.3 ? "+" : ""}</div>
          <div style={{ fontFamily: fonts.mono, fontSize: 36, letterSpacing: "0.3em", color: cue.fg, marginTop: 20, opacity: clamp((t - 0.6) * 3) }}>BUILDERS IN ONE COMMUNITY</div>
        </div>
      );
    }
    case "spin":
      return <div style={{ ...base, transform: `perspective(1400px) rotateX(${(1 - e(0.6)) * 90}deg) rotateZ(${(1 - e(0.6)) * -12}deg)` }}>{cue.text}</div>;
    case "stack":
      return (
        <div style={{ textAlign: "center" }}>
          {[0, 1, 2].map((r) => (
            <div key={r} style={{ ...base, fontSize: 210, color: r === 1 ? cue.fg : "transparent", WebkitTextStroke: r === 1 ? undefined : `2px ${cue.fg}`, transform: `translateX(${(1 - e(0.4, r * 0.08)) * (r % 2 ? -1400 : 1400)}px)` }}>
              {cue.text}
            </div>
          ))}
        </div>
      );
    case "split": {
      const [a, z] = cue.text.split(" ");
      const k = e(0.45);
      const logo = ease.outBack(clamp((t - 0.9) / 0.4), 2);
      const tag = clamp((t - 1.4) * 2);
      return (
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 300, height: 300, margin: "0 auto", position: "relative", transform: `scale(${logo})` }}>
            <Mark size={300} x={150} y={150} />
          </div>
          <div style={{ ...base, fontSize: 230, display: "flex", gap: 50, justifyContent: "center" }}>
            <span style={{ transform: `translateX(${(1 - k) * -1300}px)` }}>{a}</span>
            <span style={{ transform: `translateX(${(1 - k) * 1300}px)`, color: C.orange }}>{z}</span>
          </div>
          <div style={{ fontFamily: fonts.mono, fontSize: 34, letterSpacing: "0.3em", color: C.teal, marginTop: 26, opacity: tag }}>LEARN · CONNECT · GROW</div>
        </div>
      );
    }
  }
};

const Scene = () => {
  const b = useBeat();
  const idx = CUES.reduce((f, c, i) => (b >= c.at ? i : f), 0);
  const cue = CUES[idx];
  const wipe = ease.outExpo(progress(b, cue.at, cue.at + 0.25));
  const prev = CUES[idx - 1];
  return (
    <AbsoluteFill style={{ backgroundColor: prev?.bg ?? cue.bg }}>
      <AbsoluteFill style={{ backgroundColor: cue.bg, clipPath: `circle(${wipe * 150}% at 50% 50%)` }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${1 + 0.03 * pulse(b, Math.floor(b), 0.25)})` }}>
        <Word cue={cue} b={b} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const KineticTypography = () => (
  <EffectFrame id="kinetic-typography">
    <Scene />
  </EffectFrame>
);
