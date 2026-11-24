import formatTimelineFrame from "@/lib/format/formatTimelineFrame";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import getTimebase from "@/lib/timecode/getTimebase";
import getRulerTicks, { type RulerTick } from "@/lib/timeline/getRulerTicks";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { Painter } from "./createPainter";
import rulerHeight from "./rulerHeight";

type RulerScene = Readonly<{
  timebase: PlaybackTimebase;
  view: TimelineView;
  pixelsPerFrame: number;
}>;
type PlacedTick = RulerTick & Readonly<{ x: number }>;

const paintBaseline = (painter: Painter) => {
  const { context, ratio, width, colors } = painter;
  context.fillStyle = colors.line;
  context.fillRect(0, rulerHeight * ratio - ratio, width, ratio);
};

// A tick at its frame; major ticks also get their timecode.
const paintTick = (
  painter: Painter,
  tick: PlacedTick,
  timebase: PlaybackTimebase,
) => {
  const { context, ratio, colors } = painter;
  const tickHeight = (tick.isMajor ? 8 : 4) * ratio;
  context.fillStyle = colors.line;
  context.fillRect(tick.x, rulerHeight * ratio - tickHeight, ratio, tickHeight);
  if (!tick.isMajor) return;
  const label = formatTimelineFrame(tick.frame, timebase);
  context.fillStyle = colors.label;
  context.fillText(label, tick.x + 3 * ratio, 11 * ratio);
};

const ticksInView = (ruler: RulerScene) => {
  const { timebase, view, pixelsPerFrame } = ruler;
  return getRulerTicks({
    timebase: getTimebase(timebase.rate),
    pixelsPerFrame,
    firstFrame: view.firstFrame,
    lastFrame: view.lastFrame,
  });
};

// Ticks and timecode labels across the top, at exact frames.
const paintRuler = (painter: Painter, ruler: RulerScene) => {
  const { context, ratio } = painter;
  const { timebase, view, pixelsPerFrame } = ruler;
  const ticks = ticksInView(ruler);
  paintBaseline(painter);
  context.font = `${10 * ratio}px var(--font-mono), monospace`;
  for (const tick of ticks) {
    const offset = (tick.frame - view.firstFrame) * pixelsPerFrame;
    paintTick(painter, { ...tick, x: Math.round(offset * ratio) }, timebase);
  }
};

export default paintRuler;
