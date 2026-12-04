import type { FrameRange } from "@/lib/detect/toFrameRegions";

import findPlaybackJump from "./findPlaybackJump";

const findPlayStart = (ranges: readonly FrameRange[], frame: number) => {
  const jump = findPlaybackJump(ranges, frame);
  if (jump !== "end") return jump;
  return ranges[0]?.start ?? null;
};

export default findPlayStart;
