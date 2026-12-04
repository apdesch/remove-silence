import type { SequenceClip } from "@/lib/timeline/buildSequence";
import type { TimelineView } from "@/lib/timeline/getTimelineView";

import visibleSlice from "@/lib/timeline/visibleSlice";

type BarSpan = Readonly<{ first: number; end: number }>;

// Bar n covers source frames n × framesPerBar up to the next bar, counted
// from the file's start: scrolling or trimming never changes what a bar
// shows. Only whole bars inside the clip are drawn, so none pokes past it.
const getBarSpan = (
  clip: SequenceClip,
  view: TimelineView,
  framesPerBar: number,
): BarSpan | null => {
  const slice = visibleSlice(clip, view);
  if (!slice) return null;
  const sliceEnd = slice.sourceStart + slice.lastFrame - slice.firstFrame;
  const first = Math.max(
    Math.ceil(clip.sourceStart / framesPerBar),
    Math.floor(slice.sourceStart / framesPerBar),
  );
  const end = Math.min(
    Math.floor(clip.sourceEnd / framesPerBar),
    Math.ceil(sliceEnd / framesPerBar),
  );
  if (end <= first) return null;
  return { first, end };
};

export type { BarSpan };
export default getBarSpan;
