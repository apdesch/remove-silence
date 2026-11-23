import type { Segment } from "./fixtureSegments.ts";

const totalSeconds = (segments: readonly Segment[]) => {
  return segments.reduce((total, segment) => total + segment.seconds, 0);
};

export default totalSeconds;
