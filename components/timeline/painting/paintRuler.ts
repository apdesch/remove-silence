import type { RulerTick } from "@/lib/timeline/getRulerTicks";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { Painter } from "./createPainter";

import rulerHeight from "./rulerHeight";

type RulerScene = Readonly<{
  view: TimelineView;
  pixelsPerFrame: number;
  ticks: readonly RulerTick[];
}>;
type PlacedTick = RulerTick & Readonly<{ x: number }>;

const tickAlpha = 0.6;

const paintBaseline = (painter: Painter) => {
  const { context, ratio, width, colors } = painter;
  context.fillStyle = colors.line;
  context.fillRect(0, rulerHeight * ratio - ratio, width, ratio);
};

const paintTick = (painter: Painter, tick: PlacedTick) => {
  const { context, ratio, colors } = painter;
  const tickHeight = (tick.isMajor ? 12 : 6) * ratio;
  context.fillStyle = colors.label;
  context.globalAlpha = tickAlpha;
  context.fillRect(tick.x, rulerHeight * ratio - tickHeight, ratio, tickHeight);
  context.globalAlpha = 1;
};

const paintRuler = (painter: Painter, ruler: RulerScene) => {
  const { context, ratio } = painter;
  const { view, pixelsPerFrame, ticks } = ruler;
  paintBaseline(painter);
  for (const tick of ticks) {
    const offset = (tick.frame - view.firstFrame) * pixelsPerFrame;
    paintTick(painter, { ...tick, x: Math.round(offset * ratio) });
  }
};

export default paintRuler;
