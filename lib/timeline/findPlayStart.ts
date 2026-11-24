import type { FrameRange } from "@/lib/detect/toFrameRegions";
import findPlaybackJump from "./findPlaybackJump";

// Where playback starts when Play is pressed while playing only the ranges:
// here (null) inside one, the next range from removed material, and the
// first range from the end, as an NLE restarts at the end of a sequence.
const findPlayStart = (ranges: readonly FrameRange[], frame: number) => {
  const jump = findPlaybackJump(ranges, frame);
  if (jump !== "end") return jump;
  return ranges[0]?.start ?? null;
};

export default findPlayStart;
