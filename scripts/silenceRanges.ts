import totalSeconds from "./totalSeconds";
import type { Segment } from "./fixtureSegments";

const silenceRanges = (segments: readonly Segment[]) => {
  return segments.flatMap((segment, index) => {
    if (segment.kind === "tone") return [];
    const start = totalSeconds(segments.slice(0, index));
    return [{ start, end: start + segment.seconds }];
  });
};

export default silenceRanges;
