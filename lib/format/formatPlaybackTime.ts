import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import formatTimecode from "./formatTimecode";

// A frame is on screen from its start until the next one, so round down.
// The small nudge keeps 0.04 s at 25 fps from landing on frame 0.
const frameNudge = 1e-6;

const formatPlaybackTime = (seconds: number, timebase: PlaybackTimebase) => {
  const { rate, isDropFrame, startFrame } = timebase;
  const framesPerSecond = rate.numerator / rate.denominator;
  const frame = Math.floor(seconds * framesPerSecond + frameNudge);
  return formatTimecode(startFrame + frame, rate, { dropFrame: isDropFrame });
};

export default formatPlaybackTime;
