import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

const largestTimescale = 2 ** 31 - 1;

const greatestDivisor = (first: number, second: number): number => {
  return second === 0 ? first : greatestDivisor(second, first % second);
};

// MP4 and QuickTime state each track's trimmed length (AAC drops its
// padding this way) on the file's overall clock, 1/1000 s by default:
// 148,949 samples came out as 148,944. A clock both the frame rate and
// the sample rate divide into keeps both lengths exact (240,000 for
// 29.97 fps with 48 kHz). A variable rate's average can need a bigger
// clock than the file can hold; the sample rate alone keeps the audio
// exact.
const movieTimescale = (rate: FrameRate, sampleRate: number) => {
  const divisor = greatestDivisor(rate.numerator, sampleRate);
  const exact = (rate.numerator / divisor) * sampleRate;
  return exact > largestTimescale ? sampleRate : exact;
};

export default movieTimescale;
