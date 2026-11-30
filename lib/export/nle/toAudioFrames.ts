import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Sequence } from "@/lib/timeline/buildSequence";
import tidyKeptRanges from "../tidyKeptRanges";
import type { NleClip } from "./toNleTimeline";

type AudioPlacement = Readonly<{
  rate: FrameRate;
  isDropFrame: boolean;
  startFrame: number;
  sourceFrames: number;
  recordFrames: number;
  clips: readonly NleClip[];
}>;

// An audio file has no frame rate, but an editor's timeline does: 29.97
// drop-frame, the most common for video work.
const editorRate: FrameRate = { numerator: 30000, denominator: 1001 };

// Hundredths of a second to 29.97 frames: × 30000 / (1001 × 100), in
// whole numbers so nothing drifts.
const toFrames = (hundredths: number, round: (value: number) => number) => {
  return round((hundredths * 300) / 1001);
};

// Kept clips round outward to whole frames, so no word is clipped;
// clips that now touch merge. Record places are counted again in frames:
// back to back for ripple, at the source place with gaps.
const placeClips = (sequence: Sequence): NleClip[] => {
  const ranges = tidyKeptRanges(sequence.clips.map((clip) => ({
    start: toFrames(clip.sourceStart, Math.floor),
    end: toFrames(clip.sourceEnd, Math.ceil),
  })));
  let at = 0;
  return ranges.map(({ start, end }) => {
    const recordIn = sequence.mode === "gaps" ? start : at;
    at += end - start;
    return { sourceIn: start, sourceOut: end, recordIn };
  });
};

// An audio-only edit (counted in hundredths) as a 29.97 drop-frame
// editor timeline starting at 00:00:00;00.
const toAudioFrames = (
  sequence: Sequence,
  sourceHundredths: number,
): AudioPlacement => {
  const clips = placeClips(sequence);
  const sourceFrames = toFrames(sourceHundredths, Math.ceil);
  const rippled = clips.reduce((total, clip) => {
    return total + clip.sourceOut - clip.sourceIn;
  }, 0);
  return {
    rate: editorRate,
    isDropFrame: true,
    startFrame: 0,
    sourceFrames,
    recordFrames: sequence.mode === "gaps" ? sourceFrames : rippled,
    clips,
  };
};

export default toAudioFrames;
