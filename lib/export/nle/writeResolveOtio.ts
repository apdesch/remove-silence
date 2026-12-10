import type { NleTimeline } from "./toNleTimeline";

import framesToTimecode from "@/lib/timecode/framesToTimecode";
import timecodeToFrames from "@/lib/timecode/timecodeToFrames";

import writeOtio from "./writeOtio";

// OpenTimelineIO can't say drop-frame, so Resolve reads the start as
// non-drop: frame 107,892 shows 00:59:56:12, not 01:00:00;00. This is the
// frame it reads as the file's own start.
const toResolveStart = ({ startFrame, rate, isDropFrame }: NleTimeline) => {
  const options = { dropFrame: isDropFrame };
  const start = framesToTimecode(startFrame, rate, options) ?? "";
  return timecodeToFrames(start.replace(";", ":"), rate) ?? startFrame;
};

const writeResolveOtio = (timeline: NleTimeline) => {
  return writeOtio(timeline, toResolveStart(timeline));
};

export default writeResolveOtio;
