import type { FrameRange } from "./toFrameRegions";

const noSilenceMessage = "No silence found. Try raising the threshold.";
const noSpeechMessage = "No speech found. Try lowering the threshold.";

const describeDetectionResult = (
  ranges: readonly FrameRange[] | null,
  totalFrames: number,
) => {
  if (ranges === null) return "Detecting silence…";
  if (ranges.length === 0) return noSilenceMessage;
  const [first] = ranges;
  const coversAll = first?.start === 0 && first.end === totalFrames;
  if (ranges.length === 1 && coversAll) return noSpeechMessage;
  if (ranges.length === 1) return "1 silence found";
  return `${ranges.length} silences found`;
};

export default describeDetectionResult;
