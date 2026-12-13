import type { Sequence } from "@/lib/timeline/buildSequence";
import type { TimelineView } from "@/lib/timeline/getTimelineView";

import tapeSampleRate from "@/lib/tape/tapeSampleRate";
import visibleSlice from "@/lib/timeline/visibleSlice";

type SampleRange = Readonly<{ start: number; end: number }>;

// Past this much audio in view the peak levels are as fine as the screen
// can show (DECISIONS #130), so no samples are fetched.
const longestSamples = tapeSampleRate * 30;

// The file's samples (48 kHz) behind the view, from a frame before the
// first visible frame of any clip to a frame after the last, or null when
// there's too much to fetch. The waveform's edge columns can start before
// the first visible frame; without the frame before, a column a few samples
// short of the fetched audio dropped the view to the coarse peak levels.
// A column drawn from samples is under 5 ms, always less than a frame.
const visibleSampleRange = (
  sequence: Sequence,
  view: TimelineView,
  samplesPerFrame: number,
): SampleRange | null => {
  let first = Number.POSITIVE_INFINITY;
  let last = Number.NEGATIVE_INFINITY;
  for (const clip of sequence.clips) {
    const slice = visibleSlice(clip, view);
    if (!slice) continue;
    const length = slice.lastFrame - slice.firstFrame;
    first = Math.min(first, slice.sourceStart);
    last = Math.max(last, slice.sourceStart + length);
  }
  const start = Math.max(Math.floor((first - 1) * samplesPerFrame), 0);
  const end = Math.ceil((last + 1) * samplesPerFrame);
  const isFetchable = end > start && end - start <= longestSamples;
  return isFetchable ? { start, end } : null;
};

export type { SampleRange };
export default visibleSampleRange;
