import type { TimelineView } from "@/lib/timeline/getTimelineView";

import visibleFrames from "@/lib/timeline/visibleFrames";

type ColumnSpan = Readonly<{ first: number; end: number }>;

// Column n covers source frames n × framesPerColumn up to the next column,
// counted from the file's start: scrolling never changes what a column
// shows. Only whole columns inside the file are drawn, so none pokes past
// its end.
const getColumnSpan = (
  totalFrames: number,
  view: TimelineView,
  framesPerColumn: number,
): ColumnSpan | null => {
  const visible = visibleFrames(totalFrames, view);
  if (!visible) return null;
  const first = Math.floor(visible.start / framesPerColumn);
  const end = Math.min(
    Math.floor(totalFrames / framesPerColumn),
    Math.ceil(visible.end / framesPerColumn),
  );
  if (end <= first) return null;
  return { first, end };
};

export default getColumnSpan;
