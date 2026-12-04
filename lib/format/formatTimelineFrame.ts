import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";

import formatAudioClock from "./formatAudioClock";
import formatTimecode from "./formatTimecode";

// Every timecode the app shows goes through here: video frames as
// timecode, an audio file's hundredths as a DAW-style clock.
const formatTimelineFrame = (frame: number, timebase: PlaybackTimebase) => {
  const total = timebase.startFrame + frame;
  if (timebase.isAudioClock) return formatAudioClock(total);
  const options = { dropFrame: timebase.isDropFrame };
  return formatTimecode(total, timebase.rate, options);
};

export default formatTimelineFrame;
