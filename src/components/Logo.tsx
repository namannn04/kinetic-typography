import { C } from "../theme";
import { clamp, ease, progress } from "../lib/motion";

// Geek Room mark (from geekroom.co.in/icon.svg): teal </> brackets, orange slash, two eyes.
export const LEFT = "M169 74 L52 192 L170 310 L170 255";
export const RIGHT = "M303 74 L420 176 L303 277 L340 311";
export const SLASH =
  "M276 64 L279 73 L277 81 L275 89 L272 97 L270 105 L268 113 L266 121 L264 129 L262 137 L259 145 L257 153 L255 161 L253 169 L251 177 L248 185 L246 193 L244 201 L242 209 L240 217 L237 225 L235 233 L233 241 L230 249 L228 257 L226 265 L224 273 L222 281 L219 289 L217 297 L215 305 L212 313 L210 321 L209 323 L206 324 L204 322 L202 319 L200 315 L198 311 L197 308 L196 306 L195 302 L194 299 L195 295 L196 291 L197 285 L198 283 L199 276 L200 267 L202 263 L204 259 L205 248 L207 244 L208 243 L209 233 L210 231 L212 227 L214 221 L215 213 L217 208 L218 207 L219 203 L220 199 L222 191 L224 187 L225 176 L227 170 L229 168 L230 165 L231 155 L233 151 L234 150 L235 141 L236 139 L238 134 L240 131 L241 119 L242 117 L244 115 L245 112 L246 103 L248 99 L250 95 L251 92 L253 86 L254 85 L255 80 L257 76 L260 75 L262 72 L264 71 L266 70 L269 68 L272 67 L273 66 Z";
const BRACKET_LEN = 420;

/**
 * Animated mark. `b` is the current beat, `start` when it begins drawing.
 * Brackets draw over 1 beat, slash drops on start+1.5, eyes pop on start+2. `blinks` = beats to blink on.
 */
export const Logo = ({ b: beat, start, size, eyeColor = C.paper, blinks = [], lookX = 0, speed = 1 }: { b: number; start: number; size: number; eyeColor?: string; blinks?: number[]; lookX?: number; speed?: number }) => {
  const b = start + (beat - start) * speed; // speed > 1 compresses the draw-on
  const draw = ease.inOutCubic(progress(b, start, start + 1.2));
  const slash = ease.outBack(progress(b, start + 1.2, start + 1.7), 2.5);
  const slashDrop = (1 - ease.outExpo(progress(b, start + 1.2, start + 1.6))) * -260;
  const eyes = ease.outBack(progress(b, start + 1.8, start + 2.2), 3);
  const blink = blinks.reduce((m, at) => Math.max(m, beat >= at && beat < at + 0.3 ? Math.sin(((beat - at) / 0.3) * Math.PI) : 0), 0);
  return (
    <svg width={size} height={size} viewBox="16 -26 440 440" style={{ overflow: "visible" }}>
      <g fill="none" stroke={C.teal} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round">
        <path d={LEFT} strokeDasharray={BRACKET_LEN} strokeDashoffset={BRACKET_LEN * (1 - draw)} />
        <path d={RIGHT} strokeDasharray={BRACKET_LEN} strokeDashoffset={BRACKET_LEN * (1 - draw)} />
      </g>
      <g transform={`translate(0 ${slashDrop}) translate(236 194) scale(${clamp(slash, 0, 2)}) translate(-236 -194)`}>
        <path fill={C.orange} d={SLASH} />
      </g>
      {[158.5, 310.5].map((cx) => (
        <ellipse key={cx} cx={cx + lookX * 10} cy={185} rx={27.5 * eyes} ry={27.5 * eyes * (1 - 0.9 * blink)} fill={eyeColor} />
      ))}
    </svg>
  );
};
