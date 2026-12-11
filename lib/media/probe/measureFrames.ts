import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type MeasuredFrames = Readonly<{ rate: FrameRate; seconds: number }>;

const greatestDivisor = (first: number, second: number): number => {
  return second === 0 ? first : greatestDivisor(second, first % second);
};

const toRate = (gaps: number, seconds: number): FrameRate => {
  const numerator = gaps * 1000;
  const denominator = Math.max(Math.round(seconds * 1000), 1);
  const divisor = greatestDivisor(numerator, denominator);
  return {
    numerator: numerator / divisor,
    denominator: denominator / divisor,
  };
};

// The frames' average rate, and how long they last, from the times they're
// shown. The last one is given the average length, since nothing follows
// it. Null for fewer than two frames.
const measureFrames = (times: readonly number[]): MeasuredFrames | null => {
  const first = times[0] ?? 0;
  const last = times.at(-1) ?? 0;
  if (!(last > first)) return null;
  const gaps = times.length - 1;
  const span = last - first;
  return { rate: toRate(gaps, span), seconds: (span * times.length) / gaps };
};

export default measureFrames;
