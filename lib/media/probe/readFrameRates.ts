import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { ProbeStream } from "./probeSchema";

import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

import measureFrames from "./measureFrames";
import parseFrameRate from "./parseFrameRate";

type FrameRates = Readonly<{
  frameRate: FrameRate;
  // The rate the file claims, which editors read it at.
  nominalFrameRate: FrameRate;
  isVariableFrameRate: boolean;
}>;

const rateTolerance = 0.01;
const driftTolerance = 0.5;

// Film's 23.976, less a rounding error.
const lowestRate = 23.9;
const defaultRate: FrameRate = { numerator: 60, denominator: 1 };

const ratesDiffer = (first: FrameRate, second: FrameRate) => {
  const difference = toFramesPerSecond(first) - toFramesPerSecond(second);
  return Math.abs(difference) > rateTolerance;
};

const readClaims = (stream: ProbeStream) => {
  const claims = [stream.r_frame_rate, stream.avg_frame_rate];
  return claims.flatMap((claim) => parseFrameRate(claim) ?? []);
};

// With no frame times to go by, the rate varies when the two the file
// claims differ, and the average is the one to count with.
const compareClaims = (claims: readonly FrameRate[]): FrameRates | null => {
  const [nominal, average] = claims;
  if (!nominal) return null;
  const isVariable = average !== undefined && ratesDiffer(nominal, average);
  return {
    frameRate: isVariable ? average : nominal,
    nominalFrameRate: nominal,
    isVariableFrameRate: isVariable,
  };
};

// True when every frame is shown where counting at this rate puts it.
const keepsRate = (times: readonly number[], rate: FrameRate) => {
  const perSecond = toFramesPerSecond(rate);
  const start = times[0] ?? 0;
  return times.every((time, frame) => {
    return Math.abs((time - start) * perSecond - frame) < driftTolerance;
  });
};

// A screen recording stores a frame only when the picture changes, so its
// average can be too low to cut on.
const toCuttingRate = (average: FrameRate) => {
  return toFramesPerSecond(average) < lowestRate ? defaultRate : average;
};

// The stream's frame rate: the one the file claims if its frames keep to
// it, else their average. A claim alone can't be trusted: an MKV states one
// rate however much it varies, and a browser's recording can state 1000.
const readFrameRates = (stream: ProbeStream, times: readonly number[]) => {
  const claims = readClaims(stream);
  const measured = measureFrames(times);
  if (!measured) return compareClaims(claims);
  const steady = claims.find((rate) => keepsRate(times, rate));
  const frameRate = steady ?? toCuttingRate(measured.rate);
  return {
    frameRate,
    nominalFrameRate: steady ?? claims[0] ?? frameRate,
    isVariableFrameRate: steady === undefined,
  };
};

export default readFrameRates;
