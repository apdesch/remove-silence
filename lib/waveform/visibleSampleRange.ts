import type { TimelineView } from "@/lib/timeline/getTimelineView";

import tapeSampleRate from "@/lib/tape/tapeSampleRate";
import visibleFrames from "@/lib/timeline/visibleFrames";

type SampleRange = Readonly<{ start: number; end: number }>;

// Past this much audio in view the peak levels are as fine as the screen
// can show (DECISIONS #130), so no samples are fetched.
const longestSamples = tapeSampleRate * 30;

// The file's samples (48 kHz) behind the view, from a frame before the
// first visible frame to a frame after the last, or null when there's too
// much to fetch. The waveform's edge columns can start before
// the first visible frame; without the frame before, a column a few samples
// short of the fetched audio dropped the view to the coarse peak levels.
// A column drawn from samples is under 5 ms, always less than a frame.
const visibleSampleRange = (
  totalFrames: number,
  view: TimelineView,
  samplesPerFrame: number,
): SampleRange | null => {
  const visible = visibleFrames(totalFrames, view);
  if (!visible) return null;
  const start = Math.max(Math.floor((visible.start - 1) * samplesPerFrame), 0);
  const end = Math.ceil((visible.end + 1) * samplesPerFrame);
  const isFetchable = end - start <= longestSamples;
  return isFetchable ? { start, end } : null;
};

export type { SampleRange };
export default visibleSampleRange;
