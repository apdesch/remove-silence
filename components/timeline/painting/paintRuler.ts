import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { RulerTick } from "@/lib/timeline/getRulerTicks";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { Painter } from "./createPainter";

import formatTimelineFrame from "@/lib/format/formatTimelineFrame";
import getTimebase from "@/lib/timecode/getTimebase";
import getRulerTicks from "@/lib/timeline/getRulerTicks";

import rulerHeight from "./rulerHeight";
import toCanvasFont from "./toCanvasFont";

type RulerScene = Readonly<{
  timebase: PlaybackTimebase;
  view: TimelineView;
  pixelsPerFrame: number;
  majorStep: number;
}>;

type PlacedTick = RulerTick & Readonly<{ x: number }>;

const tickAlpha = 0.6;

const paintBaseline = (painter: Painter) => {
  const { context, ratio, width, colors } = painter;
  context.fillStyle = colors.line;
  context.fillRect(0, rulerHeight * ratio - ratio, width, ratio);
};

const paintTick = (
  painter: Painter,
  tick: PlacedTick,
  timebase: PlaybackTimebase,
) => {
  const { context, ratio, colors } = painter;
  const tickHeight = (tick.isMajor ? 12 : 6) * ratio;
  // The label color, dimmed: the border color was too faint to read the
  // ticks by, and the full label color would compete with the labels.
  context.fillStyle = colors.label;
  context.globalAlpha = tickAlpha;
  context.fillRect(tick.x, rulerHeight * ratio - tickHeight, ratio, tickHeight);
  context.globalAlpha = 1;
  if (!tick.isMajor) return;
  const label = formatTimelineFrame(tick.frame, timebase);
  const x = tick.x + 4 * ratio;
  // A label cut off at the edge reads as a different time, so it's left out.
  if (x + context.measureText(label).width > painter.width) return;
  context.fillText(label, x, 13 * ratio);
};

const ticksInView = (ruler: RulerScene) => {
  const { timebase, view, pixelsPerFrame, majorStep } = ruler;
  return getRulerTicks({
    timebase: getTimebase(timebase.rate),
    pixelsPerFrame,
    majorStep,
    firstFrame: view.firstFrame,
    lastFrame: view.lastFrame,
  });
};

const paintRuler = (painter: Painter, ruler: RulerScene) => {
  const { context, ratio } = painter;
  const { timebase, view, pixelsPerFrame } = ruler;
  paintBaseline(painter);
  context.font = toCanvasFont(11 * ratio, painter.monoFont);
  for (const tick of ticksInView(ruler)) {
    const offset = (tick.frame - view.firstFrame) * pixelsPerFrame;
    paintTick(painter, { ...tick, x: Math.round(offset * ratio) }, timebase);
  }
};

export default paintRuler;
