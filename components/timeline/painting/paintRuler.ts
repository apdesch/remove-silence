import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { RulerTick } from "@/lib/timeline/getRulerTicks";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { Painter } from "./createPainter";

import getTimebase from "@/lib/timecode/getTimebase";
import getRulerTicks from "@/lib/timeline/getRulerTicks";

import rulerHeight from "./rulerHeight";

type RulerScene = Readonly<{
  timebase: PlaybackTimebase;
  view: TimelineView;
  pixelsPerFrame: number;
}>;
type PlacedTick = RulerTick & Readonly<{ x: number }>;

const tickAlpha = 0.6;

const paintBaseline = (painter: Painter) => {
  const { context, ratio, width, colors } = painter;
  context.fillStyle = colors.line;
  context.fillRect(0, rulerHeight * ratio - ratio, width, ratio);
};

// The labels are text over the canvas (RulerLabels), not painted here.
const paintTick = (painter: Painter, tick: PlacedTick) => {
  const { context, ratio, colors } = painter;
  const tickHeight = (tick.isMajor ? 12 : 6) * ratio;
  // The label color, dimmed: the border color was too faint to read the
  // ticks by, and the full label color would compete with the labels.
  context.fillStyle = colors.label;
  context.globalAlpha = tickAlpha;
  context.fillRect(tick.x, rulerHeight * ratio - tickHeight, ratio, tickHeight);
  context.globalAlpha = 1;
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

const paintRuler = (painter: Painter, ruler: RulerScene) => {
  const { view, pixelsPerFrame } = ruler;
  paintBaseline(painter);
  for (const tick of ticksInView(ruler)) {
    const offset = (tick.frame - view.firstFrame) * pixelsPerFrame;
    paintTick(painter, { ...tick, x: Math.round(offset * painter.ratio) });
  }
};

export default paintRuler;
