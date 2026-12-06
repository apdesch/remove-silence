"use client";

import { useLayoutEffect, useRef } from "react";

import type { FC } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Sequence } from "@/lib/timeline/buildSequence";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

import useTheme from "@/components/theme/useTheme";

import { chooseMajorStep, getRulerTicks } from "@/lib/timeline/getRulerTicks";
import createPainter from "./painting/createPainter";
import paintRuler from "./painting/paintRuler";
import paintWaveform from "./painting/paintWaveform";

type TimelineCanvasProps = {
  lanes: readonly (readonly PeakLevel[])[];
  silences: readonly FrameRange[] | null;
  timebase: PlaybackTimebase;
  sequence: Sequence;
  sourceFrames: number;
  view: TimelineView;
};

// One canvas the size of the visible area, redrawn for the current view, so
// a long file never needs a huge canvas. The painters live in ./painting.
const TimelineCanvas: FC<TimelineCanvasProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { themeId, isDark } = useTheme();
  // The major step the ruler is currently showing. Kept between paints so a
  // resize doesn't flick the step back and forth across a threshold.
  const currentStepRef = useRef<number | undefined>(undefined);

  // Before the browser paints, so the waveform and the overlays above it
  // always show the same scroll position.
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const paint = () => {
      const ratio = window.devicePixelRatio || 1;
      // Setting a size reallocates the canvas even when it's the same, so
      // it's set only when it changes.
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      context.clearRect(0, 0, canvas.width, canvas.height);
      const { firstFrame, lastFrame } = props.view;
      const pixelsPerFrame =
        canvas.clientWidth / Math.max(1, lastFrame - firstFrame);
      const { timebase, view } = props;
      const majorStep = chooseMajorStep(
        timebase,
        pixelsPerFrame,
        currentStepRef.current,
      );
      currentStepRef.current = majorStep;
      const ticks = getRulerTicks({
        timebase,
        pixelsPerFrame,
        firstFrame,
        lastFrame,
        currentStep: majorStep,
      });
      const painter = createPainter(canvas, context, ratio);
      paintRuler(painter, { view, pixelsPerFrame, ticks });
      paintWaveform(painter, {
        lanes: props.lanes,
        silences: props.silences,
        sequence: props.sequence,
        sourceFrames: props.sourceFrames,
        view: props.view,
        pixelsPerFrame,
      });
    };

    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [props, themeId, isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="absolute inset-0 size-full"
    />
  );
};

export default TimelineCanvas;
