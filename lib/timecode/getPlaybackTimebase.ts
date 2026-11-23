import audioOnlyFrameRate from "./audioOnlyFrameRate";
import isDropFrameRate from "./isDropFrameRate";
import type { FrameRate } from "./isValidFrameRate";
import timecodeToFrames from "./timecodeToFrames";

type PlaybackSource = {
  video: { frameRate: FrameRate } | null;
  startTimecode: { text: string; dropFrame: boolean } | null;
};
type PlaybackTimebase = {
  rate: FrameRate;
  isDropFrame: boolean;
  startFrame: number;
};

const getPlaybackTimebase = (source: PlaybackSource): PlaybackTimebase => {
  const rate = source.video?.frameRate ?? audioOnlyFrameRate;
  const { startTimecode } = source;
  if (!startTimecode) return { rate, isDropFrame: false, startFrame: 0 };

  const isDropFrame = startTimecode.dropFrame && isDropFrameRate(rate);
  const startFrame = timecodeToFrames(startTimecode.text, rate) ?? 0;
  return { rate, isDropFrame, startFrame };
};

export type { PlaybackTimebase };
export default getPlaybackTimebase;
