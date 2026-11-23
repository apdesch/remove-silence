"use client";

import { useEffect, useRef, type FC } from "react";
import type { Ranges } from "@/components/analysis/useAnalysis";
import useTheme from "@/components/theme/useTheme";
import formatTimecode from "@/lib/format/formatTimecode";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import getRulerTicks from "@/lib/timeline/getRulerTicks";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import getWaveformColumns from "@/lib/waveform/getWaveformColumns";

type TimelineView = { firstFrame: number; lastFrame: number };
type TimelineCanvasProps = {
  lanes: readonly (readonly PeakLevel[])[];
  ranges: Ranges;
  timebase: PlaybackTimebase;
  totalFrames: number;
  view: TimelineView;
};
type Painter = {
  context: CanvasRenderingContext2D;
  ratio: number;
  width: number;
  height: number;
  colors: Record<"wave" | "silent" | "label" | "line", string>;
};

const rulerHeight = 22;
const barWidth = 2;
const barGap = 1;

const readColors = (canvas: HTMLCanvasElement) => {
  const style = getComputedStyle(canvas);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    wave: read("--wave"),
    silent: read("--wave-silent"),
    label: read("--muted-foreground"),
    line: read("--border"),
  };
};

const isSilentFrame = (ranges: Ranges, frame: number) => {
  return (ranges ?? []).some((range) => {
    return frame >= range.start && frame < range.end;
  });
};

// Ticks and timecode labels across the top, at exact frames.
const paintRuler = (
  painter: Painter,
  props: TimelineCanvasProps,
  pixelsPerFrame: number,
) => {
  const { context, ratio, width, colors } = painter;
  const { timebase, view } = props;
  const ticks = getRulerTicks({
    timebase: Math.round(timebase.rate.numerator / timebase.rate.denominator),
    pixelsPerFrame,
    firstFrame: view.firstFrame,
    lastFrame: view.lastFrame,
  });
  context.fillStyle = colors.line;
  context.fillRect(0, rulerHeight * ratio - ratio, width, ratio);
  context.font = `${10 * ratio}px var(--font-mono), monospace`;
  for (const tick of ticks) {
    const offset = (tick.frame - view.firstFrame) * pixelsPerFrame;
    const x = Math.round(offset * ratio);
    const tickHeight = (tick.isMajor ? 8 : 4) * ratio;
    context.fillStyle = colors.line;
    context.fillRect(x, rulerHeight * ratio - tickHeight, ratio, tickHeight);
    if (!tick.isMajor) continue;
    const frame = timebase.startFrame + tick.frame;
    const options = { dropFrame: timebase.isDropFrame };
    const label = formatTimecode(frame, timebase.rate, options);
    context.fillStyle = colors.label;
    context.fillText(label, x + 3 * ratio, 11 * ratio);
  }
};

type Lane = { peaks: readonly PeakLevel[]; top: number; height: number };

// Mirrored bars for one lane; bars inside a silence are paler.
const paintLane = (
  painter: Painter,
  props: TimelineCanvasProps,
  lane: Lane,
  pixelsPerFrame: number,
) => {
  const { context, ratio, width, colors } = painter;
  const { ranges, totalFrames, view } = props;
  const step = (barWidth + barGap) * ratio;
  const columns = getWaveformColumns(lane.peaks, Math.floor(width / step), {
    start: view.firstFrame / totalFrames,
    end: view.lastFrame / totalFrames,
  });
  const middle = lane.top + lane.height / 2;
  const halfHeight = lane.height / 2 - 3 * ratio;
  columns.maximums.forEach((maximum, column) => {
    const minimum = columns.minimums[column] ?? 0;
    const frame = view.firstFrame + (column * step) / ratio / pixelsPerFrame;
    const isSilent = isSilentFrame(ranges, frame);
    context.fillStyle = isSilent ? colors.silent : colors.wave;
    const barTop = middle - maximum * halfHeight;
    const barHeight = Math.max(ratio, (maximum - minimum) * halfHeight);
    context.fillRect(column * step, barTop, barWidth * ratio, barHeight);
  });
};

// The band under the ruler is split into one lane per channel shown (one,
// or L above R for stereo), with a thin line and a label between them.
const paintWaveform = (
  painter: Painter,
  props: TimelineCanvasProps,
  pixelsPerFrame: number,
) => {
  const { context, ratio, width, height, colors } = painter;
  const top = rulerHeight * ratio;
  const laneHeight = (height - top) / Math.max(1, props.lanes.length);
  const labels = props.lanes.length === 2 ? ["L", "R"] : [];
  props.lanes.forEach((peaks, index) => {
    const laneTop = top + index * laneHeight;
    const lane = { peaks, top: laneTop, height: laneHeight };
    paintLane(painter, props, lane, pixelsPerFrame);
    if (index > 0) {
      context.fillStyle = colors.line;
      context.fillRect(0, laneTop, width, ratio);
    }
    const label = labels[index];
    if (!label) return;
    context.fillStyle = colors.label;
    context.fillText(label, 4 * ratio, laneTop + 12 * ratio);
  });
};

// One canvas the size of the visible area, redrawn for the current view, so
// a long file never needs a huge canvas.
const TimelineCanvas: FC<TimelineCanvasProps> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { themeId, isDark } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const paint = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      const { firstFrame, lastFrame } = props.view;
      const visibleFrames = Math.max(1, lastFrame - firstFrame);
      const pixelsPerFrame = canvas.clientWidth / visibleFrames;
      const painter = {
        context,
        ratio,
        width: canvas.width,
        height: canvas.height,
        colors: readColors(canvas),
      };
      context.clearRect(0, 0, canvas.width, canvas.height);
      paintRuler(painter, props, pixelsPerFrame);
      paintWaveform(painter, props, pixelsPerFrame);
    };

    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [props, themeId, isDark]);

  return <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />;
};

export default TimelineCanvas;
