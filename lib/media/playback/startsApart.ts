import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type TrackInfo = Readonly<{
  audio: Readonly<{ sampleRate: number; offsetSamples: number }>;
  video: Readonly<{ frameRate: FrameRate }> | null;
}>;

// True when the sound and the picture start a frame or more apart.
// Browsers disagree about playing such a file, so it plays from a copy
// that starts both together.
const startsApart = ({ audio, video }: TrackInfo) => {
  if (!video) return false;
  const { numerator, denominator } = video.frameRate;
  const frameSamples = (audio.sampleRate * denominator) / numerator;
  return Math.abs(audio.offsetSamples) >= frameSamples;
};

export default startsApart;
