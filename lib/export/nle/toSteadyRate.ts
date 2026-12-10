import type { UploadedVideo } from "@/lib/media/uploadMedia";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

import editorFrameRates from "./editorFrameRates";
import toEditorRate from "./toEditorRate";

// Audio files aren't offered 59.94, but a video can be.
const standardRates: readonly FrameRate[] = [
  ...editorFrameRates.options.map(({ rate }) => rate),
  { numerator: 60000, denominator: 1001 },
];

const isSameRate = (first: FrameRate, second: FrameRate) => {
  const left = first.numerator * second.denominator;
  return left === second.numerator * first.denominator;
};

const findClosestRate = (target: FrameRate) => {
  const distance = (rate: FrameRate) => {
    return Math.abs(toFramesPerSecond(rate) - toFramesPerSecond(target));
  };
  return standardRates.reduce((closest, rate) => {
    return distance(rate) < distance(closest) ? rate : closest;
  });
};

// The standard rate for a video whose own varies: the one its file claims,
// which editors read it at, or the closest to its average when that isn't
// standard (phones can claim 120).
const toSteadyRate = (video: UploadedVideo): FrameRate => {
  const claimed = toEditorRate(video.nominalFrameRate);
  const isStandard = standardRates.some((rate) => isSameRate(rate, claimed));
  return isStandard ? claimed : findClosestRate(video.frameRate);
};

export default toSteadyRate;
