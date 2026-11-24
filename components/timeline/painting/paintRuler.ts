import formatTimelineFrame from "@/lib/format/formatTimelineFrame";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import getRulerTicks, { type RulerTick } from "@/lib/timeline/getRulerTicks";
import type { Painter } from "./createPainter";
import rulerHeight from "./rulerHeight";

const paintBaseline = (painter: Painter) => {
  const { context, ratio, width, colors } = painter;
  context.fillStyle = colors.line;
  context.fillRect(0, rulerHeight * ratio - ratio, width, ratio);
};

// A tick at its frame; major ticks also get their timecode.
const paintTick = (
  painter: Painter,
  tick: RulerTick,
  x: number,
  timebase: PlaybackTimebase,
) => {
  const { context, ratio, colors } = painter;
  const tickHeight = (tick.isMajor ? 8 : 4) * ratio;
  context.fillStyle = colors.line;
  context.fillRect(x, rulerHeight * ratio - tickHeight, ratio, tickHeight);
  if (!tick.isMajor) return;
  const label = formatTimelineFrame(tick.frame, timebase);
  context.fillStyle = colors.label;
  context.fillText(label, x + 3 * ratio, 11 * ratio);
};

const ticksInView = (
  timebase: PlaybackTimebase,
  view: TimelineView,
  pixelsPerFrame: number,
) => {
  const { numerator, denominator } = timebase.rate;
  return getRulerTicks({
    timebase: Math.round(numerator / denominator),
    pixelsPerFrame,
    firstFrame: view.firstFrame,
    lastFrame: view.lastFrame,
  });
};

// Ticks and timecode labels across the top, at exact frames.
const paintRuler = (
  painter: Painter,
  timebase: PlaybackTimebase,
  view: TimelineView,
  pixelsPerFrame: number,
) => {
  const { context, ratio } = painter;
  const ticks = ticksInView(timebase, view, pixelsPerFrame);
  paintBaseline(painter);
  context.font = `${10 * ratio}px var(--font-mono), monospace`;
  for (const tick of ticks) {
    const offset = (tick.frame - view.firstFrame) * pixelsPerFrame;
    paintTick(painter, tick, Math.round(offset * ratio), timebase);
  }
};

export default paintRuler;
