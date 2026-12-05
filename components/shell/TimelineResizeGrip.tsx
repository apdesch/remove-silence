import type { FC, RefObject } from "react";

import useTimelineResize from "./useTimelineResize";
import useTimelineShare from "./useTimelineShare";

type TimelineResizeGripProps = {
  mainRef: RefObject<HTMLElement | null>;
  timelineRef: RefObject<HTMLElement | null>;
};

// Fills the gap above the timeline (taller on touch), so the whole gap is
// the target and the panels never move to make room for it.
const gripClassName = "group absolute inset-x-0 -top-3 z-10 flex h-3 cursor-row-resize touch-none items-center justify-center select-none focus-visible:outline-none pointer-coarse:-top-[18px] pointer-coarse:h-6";
const barClassName = "h-0.5 w-8 bg-border group-hover:bg-muted-foreground group-focus-visible:h-1 group-focus-visible:bg-ring group-data-[dragging=true]:bg-primary";

const TimelineResizeGrip: FC<TimelineResizeGripProps> = ({
  mainRef,
  timelineRef,
}) => {
  const { isDragging, ...handlers } = useTimelineResize({
    mainRef,
    timelineRef,
  });
  const share = useTimelineShare({ mainRef, timelineRef });
  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label="Resize timeline"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={share}
      tabIndex={0}
      data-dragging={isDragging}
      className={gripClassName}
      {...handlers}
    >
      <span className={barClassName} />
    </div>
  );
};

export default TimelineResizeGrip;
