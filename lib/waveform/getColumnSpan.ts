import type { SequenceClip } from "@/lib/timeline/buildSequence";
import type { TimelineView } from "@/lib/timeline/getTimelineView";

import visibleSlice from "@/lib/timeline/visibleSlice";

type ColumnSpan = Readonly<{ first: number; end: number }>;

// Column n covers source frames n × framesPerColumn up to the next column,
// counted from the file's start: scrolling or trimming never changes what a
// column shows. Only whole columns inside the clip are drawn, so none pokes
// past it.
const getColumnSpan = (
  clip: SequenceClip,
  view: TimelineView,
  framesPerColumn: number,
): ColumnSpan | null => {
  const slice = visibleSlice(clip, view);
  if (!slice) return null;
  const sliceEnd = slice.sourceStart + slice.lastFrame - slice.firstFrame;
  const first = Math.max(
    Math.ceil(clip.sourceStart / framesPerColumn),
    Math.floor(slice.sourceStart / framesPerColumn),
  );
  const end = Math.min(
    Math.floor(clip.sourceEnd / framesPerColumn),
    Math.ceil(sliceEnd / framesPerColumn),
  );
  if (end <= first) return null;
  return { first, end };
};

export default getColumnSpan;
