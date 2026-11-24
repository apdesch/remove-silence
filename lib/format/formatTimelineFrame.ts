import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import formatTimecode from "./formatTimecode";

// A timeline frame as timecode: offset by the file's start timecode, in
// drop-frame when the file uses it.
const formatTimelineFrame = (frame: number, timebase: PlaybackTimebase) => {
  const options = { dropFrame: timebase.isDropFrame };
  return formatTimecode(timebase.startFrame + frame, timebase.rate, options);
};

export default formatTimelineFrame;
