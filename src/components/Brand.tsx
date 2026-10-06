import { C, fonts } from "../theme";
import { WIDTH } from "../timeline";
import { LEFT, RIGHT, SLASH } from "./Logo";

/** The static Geek Room mark as SVG children (viewBox "16 -26 440 440"). */
export const BrandMarkPaths = ({ mono }: { mono?: string }) => (
  <>
    <g fill="none" stroke={mono ?? C.teal} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round">
      <path d={LEFT} />
      <path d={RIGHT} />
    </g>
    <path fill={mono ?? C.orange} d={SLASH} />
    <circle cx={158.5} cy={185} r={27.5} fill={mono ?? C.paper} />
    <circle cx={310.5} cy={185} r={27.5} fill={mono ?? C.paper} />
  </>
);

export const Mark = ({ size, x, y, mono }: { size: number; x: number; y: number; mono?: string }) => (
  <svg width={size} height={size} viewBox="16 -26 440 440" style={{ position: "absolute", left: x - size / 2, top: y - size / 2, overflow: "visible" }}>
    <BrandMarkPaths mono={mono} />
  </svg>
);

/** Crisp DOM version of drawBrand() with the same layout numbers. */
export const BrandDom = ({ logoY = 380, size = 400, textY = 790, textSize = 180, color = C.paper, mono }: { logoY?: number; size?: number; textY?: number; textSize?: number; color?: string; mono?: string }) => (
  <>
    {size > 0 && <Mark size={size} x={WIDTH / 2} y={logoY} mono={mono} />}
    <div style={{ position: "absolute", width: "100%", top: textY - textSize * 0.8, textAlign: "center", fontFamily: fonts.display, fontWeight: 900, fontSize: textSize, lineHeight: 1, color: mono ?? color, whiteSpace: "pre" }}>GEEK ROOM</div>
  </>
);
