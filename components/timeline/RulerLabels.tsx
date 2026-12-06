import type { FC } from "react";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { TimelineView } from "@/lib/timeline/getTimelineView";

import formatTimelineFrame from "@/lib/format/formatTimelineFrame";
import getTimebase from "@/lib/timecode/getTimebase";
import getOverlayWindow from "@/lib/timeline/getOverlayWindow";
import getRulerTicks from "@/lib/timeline/getRulerTicks";

type RulerLabelsProps = {
  view: TimelineView;
  contentWidth: number;
  totalFrames: number;
  timebase: PlaybackTimebase;
};

const rowClassName = "pointer-events-none absolute inset-x-0 top-0 h-8 overflow-hidden";
const labelClassName = "absolute top-1 pl-1 font-mono text-[11px] leading-none whitespace-nowrap text-muted-foreground";

// The ruler's timecodes as text over the canvas, placed in percent: while
// the window is resized the canvas's picture is stretched until it
// repaints, and text drawn into it stretched too.
const RulerLabels: FC<RulerLabelsProps> = (props) => {
  const { view, contentWidth, totalFrames, timebase } = props;
  if (contentWidth <= 0 || totalFrames <= 0) return null;
  const range = getOverlayWindow(view);
  const ticks = getRulerTicks({
    timebase: getTimebase(timebase.rate),
    pixelsPerFrame: contentWidth / totalFrames,
    firstFrame: Math.max(0, range.start),
    lastFrame: Math.min(totalFrames, range.end),
  });
  return (
    <div aria-hidden className={rowClassName}>
      {ticks.filter((tick) => tick.isMajor).map((tick) => (
        <span
          key={tick.frame}
          className={labelClassName}
          style={{ left: `${tick.frame / totalFrames * 100}%` }}
        >
          {formatTimelineFrame(tick.frame, timebase)}
        </span>
      ))}
    </div>
  );
};

export default RulerLabels;
