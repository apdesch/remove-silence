import type { FrameRate } from "./isValidFrameRate";

import isDropFrameRate from "./isDropFrameRate";
import timecodeToFrames from "./timecodeToFrames";

type PlaybackSource = {
  video: { frameRate: FrameRate } | null;
  startTimecode: { text: string; dropFrame: boolean } | null;
};

type PlaybackTimebase = {
  rate: FrameRate;
  isDropFrame: boolean;
  startFrame: number;
  // Audio-only files count hundredths, shown as a DAW-style clock.
  isAudioClock: boolean;
};

// Audio has no frames, so its timecode counts hundredths of a second,
// the same step detection snaps audio-only edges to.
const audioOnlyFrameRate: FrameRate = { numerator: 100, denominator: 1 };

const getPlaybackTimebase = (source: PlaybackSource): PlaybackTimebase => {
  const rate = source.video?.frameRate ?? audioOnlyFrameRate;
  const base = {
    rate,
    isDropFrame: false,
    startFrame: 0,
    isAudioClock: source.video === null,
  };
  const { startTimecode } = source;
  if (!startTimecode) return base;

  const isDropFrame = startTimecode.dropFrame && isDropFrameRate(rate);
  const startFrame = timecodeToFrames(startTimecode.text, rate) ?? 0;
  return { ...base, isDropFrame, startFrame };
};

export type { PlaybackTimebase };
export default getPlaybackTimebase;
