import { createContext, useContext } from "react";
import { useCurrentFrame } from "remotion";
import { FRAMES_PER_BEAT } from "../timeline";

// Scenes read time in beats through useBeat(). The montage chapter overrides it
// so it can replay any scene at any point of its own timeline.
const BeatContext = createContext<number | null>(null);

export const useBeat = () => {
  const frame = useCurrentFrame();
  const override = useContext(BeatContext);
  return override ?? frame / FRAMES_PER_BEAT;
};

export const AtBeat = ({ beat, children }: { beat: number; children: React.ReactNode }) => (
  <BeatContext.Provider value={beat}>{children}</BeatContext.Provider>
);
