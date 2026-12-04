import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";

import formatTimecode from "./formatTimecode";

const formatPlaybackTime = (seconds: number, timebase: PlaybackTimebase) => {
  const { rate, isDropFrame, startFrame } = timebase;
  const frame = frameAtSeconds(seconds, rate);
  return formatTimecode(startFrame + frame, rate, { dropFrame: isDropFrame });
};

export default formatPlaybackTime;
