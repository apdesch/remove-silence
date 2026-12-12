import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import sampleAtFrameStart from "./sampleAtFrameStart";

// What turns a frame into its first audio sample.
type AudioTiming = Readonly<{ rate: FrameRate; sampleRate: number }>;
type SampleRange = Readonly<{ start: number; end: number }>;
// The outgoing audio fading out, mixed with the incoming fading in.
type Blend = Readonly<{ out: SampleRange; into: SampleRange }>;

// The export's audio, in order: bodies, with a blend at each join that
// has one; a join without a blend is a plain cut between two bodies.
type Crossfades = Readonly<{
  bodies: readonly SampleRange[];
  blends: readonly (Blend | null)[];
}>;

// Frames each blend reaches either side of the cut: half the 4-frame
// crossfade every export uses, the shortest Final Cut takes (#135).
const halfBlend = 2;

// Each piece keeps at least one frame of its own between its two blends.
const isBlendable = (range: FrameRange) => {
  return range.end - range.start >= 2 * halfBlend + 1;
};

// Centered on the cut: the outgoing frames after the cut, and the incoming
// frames before it, all borrowed from the removed part. Both sides cover
// the same samples, so the blend gives back exactly what it borrows.
const toBlend = (
  before: FrameRange,
  after: FrameRange,
  sample: (frame: number) => number,
): Blend => {
  const cutOut = sample(before.end);
  const cutIn = sample(after.start);
  const lent = sample(before.end + halfBlend) - cutOut;
  const borrowed = cutIn - sample(after.start - halfBlend);
  return {
    out: { start: cutOut - borrowed, end: cutOut + lent },
    into: { start: cutIn - borrowed, end: cutIn + lent },
  };
};

// A 4-frame constant-gain crossfade centered on every join (#4), edges at
// each frame's first sample like every cut, so the export's length and
// every timecode stay exactly what they are without it.
const planCrossfades = (
  kept: readonly FrameRange[],
  timing: AudioTiming,
): Crossfades => {
  const sample = (frame: number) => {
    return sampleAtFrameStart(frame, timing.rate, timing.sampleRate);
  };
  const blends = kept.slice(1).map((after, index) => {
    const before = kept[index];
    if (!before || !isBlendable(before) || !isBlendable(after)) return null;
    return toBlend(before, after, sample);
  });
  const bodies = kept.map((range, index) => ({
    start: blends[index - 1]?.into.end ?? sample(range.start),
    end: blends[index]?.out.start ?? sample(range.end),
  }));
  return { bodies, blends };
};

export type { AudioTiming, Crossfades, SampleRange };
export default planCrossfades;
