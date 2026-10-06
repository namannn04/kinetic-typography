import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./timeline";
import { KineticTypography } from "./effects/KineticTypography";

export const Root = () => (
  <Composition
    id="kinetic-typography"
    component={KineticTypography}
    durationInFrames={DURATION_IN_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
