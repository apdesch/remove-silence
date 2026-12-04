import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";

import formatTimelineFrame from "./formatTimelineFrame";

const formatFrameRange = (range: FrameRange, timebase: PlaybackTimebase) => {
  const start = formatTimelineFrame(range.start, timebase);
  return `${start} – ${formatTimelineFrame(range.end, timebase)}`;
};

export default formatFrameRange;
