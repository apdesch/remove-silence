import type { Sequence } from "@/lib/timeline/buildSequence";
import type { EditorFrameRate } from "./editorFrameRates";
import type { NleClip } from "./toNleTimeline";

import tidyKeptRanges from "../tidyKeptRanges";

type AudioTarget = Readonly<{
  editorRate: EditorFrameRate;
  // A Broadcast Wave start: samples since midnight, at the file's rate.
  timeReference: number | null;
  sampleRate: number;
}>;

// Hundredths of a second to frames: × numerator / (100 × denominator),
// in whole numbers so nothing drifts.
const toFrames = (
  hundredths: number,
  target: AudioTarget,
  round: (value: number) => number,
) => {
  const { numerator, denominator } = target.editorRate.rate;
  return round((hundredths * numerator) / (100 * denominator));
};

// Kept clips round outward to whole frames, so no word is clipped;
// clips that now touch merge. Record places are counted again in frames:
// back to back for ripple, at the source place with gaps.
const placeClips = (sequence: Sequence, target: AudioTarget): NleClip[] => {
  const ranges = tidyKeptRanges(sequence.clips.map((clip) => ({
    start: toFrames(clip.sourceStart, target, Math.floor),
    end: toFrames(clip.sourceEnd, target, Math.ceil),
  })));
  let at = 0;
  return ranges.map(({ start, end }) => {
    const recordIn = sequence.mode === "gaps" ? start : at;
    at += end - start;
    return { sourceIn: start, sourceOut: end, recordIn };
  });
};

// A recorder's Broadcast Wave start becomes the timeline's start, on the
// nearest frame, so the audio lines up with camera footage; without one
// the timeline starts at zero.
const toStartFrame = (target: AudioTarget) => {
  if (target.timeReference === null) return 0;
  const { numerator, denominator } = target.editorRate.rate;
  const frames = target.timeReference * numerator;
  return Math.round(frames / (target.sampleRate * denominator));
};

// An audio-only edit (counted in hundredths) on an editor timeline at the
// chosen frame rate.
const toAudioFrames = (
  sequence: Sequence,
  sourceHundredths: number,
  target: AudioTarget,
) => {
  const clips = placeClips(sequence, target);
  const sourceFrames = toFrames(sourceHundredths, target, Math.ceil);
  const rippled = clips.reduce((total, clip) => {
    return total + clip.sourceOut - clip.sourceIn;
  }, 0);
  return {
    rate: target.editorRate.rate,
    isDropFrame: target.editorRate.isDropFrame,
    startFrame: toStartFrame(target),
    sourceFrames,
    recordFrames: sequence.mode === "gaps" ? sourceFrames : rippled,
    clips,
  };
};

export default toAudioFrames;
