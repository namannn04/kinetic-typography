/**
 * SVG filter: horizontal VHS-style tearing (stepped displacement) + RGB channel split.
 * Apply with `filter: url(#id)` on any element.
 */
export const TearFilter = ({ id, seed, tear, split }: { id: string; seed: number; tear: number; split: number }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id={id} x="-5%" y="0%" width="110%" height="100%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.00001 0.022" numOctaves={1} seed={seed} result="noise" />
      <feComponentTransfer in="noise" result="steps">
        <feFuncR type="discrete" tableValues="0.5 0.5 0.2 0.5 0.85 0.5 0.5 0.35 0.5 0.7 0.5" />
      </feComponentTransfer>
      <feColorMatrix in="steps" type="matrix" values="1 0 0 0 0  0 0 0 0 0.5  0 0 0 0 0  0 0 0 0 1" result="map" />
      <feDisplacementMap in="SourceGraphic" in2="map" scale={tear} xChannelSelector="R" yChannelSelector="G" result="torn" />
      <feColorMatrix in="torn" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
      <feOffset in="r" dx={split} result="r2" />
      <feColorMatrix in="torn" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
      <feOffset in="gb" dx={-split} result="gb2" />
      <feBlend in="r2" in2="gb2" mode="screen" />
    </filter>
  </svg>
);
