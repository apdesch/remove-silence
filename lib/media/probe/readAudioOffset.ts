type TrackTiming = Readonly<{
  frameCount: number | null;
  // When each frame is shown, in seconds; empty when the file doesn't say.
  frameTimes: readonly number[];
  videoStart: number | null;
  audioStart: number | null;
  // When the last packet ends, for a file that stores no length.
  endSeconds: number | null;
}>;

type Lengths = Readonly<{ sampleRate: number; durationSeconds: number }>;

// How many of its samples the audio starts after the first frame;
// negative when it starts before. A start past the video's end is a broken
// time rather than a real gap.
const readAudioOffset = (timing: TrackTiming, lengths: Lengths) => {
  const { videoStart, audioStart } = timing;
  if (videoStart === null || audioStart === null) return 0;
  const seconds = audioStart - videoStart;
  if (Math.abs(seconds) >= lengths.durationSeconds) return 0;
  return Math.round(seconds * lengths.sampleRate);
};

export type { TrackTiming };
export default readAudioOffset;
