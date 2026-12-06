"use client";

import { useRef } from "react";
import type { FC } from "react";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { TimelineView } from "@/lib/timeline/getTimelineView";

import { chooseMajorStep, getRulerTicks } from "@/lib/timeline/getRulerTicks";
import getTimebase from "@/lib/timecode/getTimebase";
import formatTimelineFrame from "@/lib/format/formatTimelineFrame";

import "./RulerLabels.css";

type RulerLabelsProps = {
  timebase: PlaybackTimebase;
  view: TimelineView;
  pixelsPerFrame: number;
};

// The timeline ruler's timecode labels, painted as DOM elements so they can
// fade in when they appear (150 ms, none with reduced motion). Labels that
// leave just go; they never cross-fade. The major step is chosen with the same
// hysteresis as the canvas ticks (192 px dense / 96 px sparse), so ticks and
// labels always agree.
const RulerLabels: FC<RulerLabelsProps> = ({
  timebase,
  view,
  pixelsPerFrame,
}) => {
  const currentStepRef = useRef<number | undefined>(undefined);
  const timebasis = getTimebase(timebase.rate);
  const majorStep = chooseMajorStep(
    timebasis,
    pixelsPerFrame,
    currentStepRef.current,
  );
  currentStepRef.current = majorStep;
  const ticks = getRulerTicks({
    timebase: timebasis,
    pixelsPerFrame,
    firstFrame: view.firstFrame,
    lastFrame: view.lastFrame,
    currentStep: majorStep,
  });

  return (
    <div className="absolute inset-x-0 top-0 h-[32px] pointer-events-none">
      {ticks.map((tick) => {
        if (!tick.isMajor) return null;
        const offset = (tick.frame - view.firstFrame) * pixelsPerFrame;
        return (
          <span
            key={tick.frame}
            className="ruler-label"
            style={{ left: `${Math.round(offset)}px` }}
          >
            {formatTimelineFrame(tick.frame, timebase)}
          </span>
        );
      })}
    </div>
  );
};

export default RulerLabels;
