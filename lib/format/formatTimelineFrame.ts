import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import formatTimecode from "./formatTimecode";

const formatTimelineFrame = (frame: number, timebase: PlaybackTimebase) => {
  const options = { dropFrame: timebase.isDropFrame };
  return formatTimecode(timebase.startFrame + frame, timebase.rate, options);
};

export default formatTimelineFrame;
