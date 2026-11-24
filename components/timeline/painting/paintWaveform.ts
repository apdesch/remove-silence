import visibleSlice from "@/lib/timeline/visibleSlice";
import type { Painter } from "./createPainter";
import paintSlice, { type Lane, type WaveformScene } from "./paintSlice";
import rulerHeight from "./rulerHeight";

const paintLane = (painter: Painter, scene: WaveformScene, lane: Lane) => {
  for (const clip of scene.sequence.clips) {
    const slice = visibleSlice(clip, scene.view);
    if (slice) paintSlice(painter, scene, { lane, slice });
  }
};

// The band under the ruler is split into one lane per channel shown (one,
// or L above R for stereo), with a thin line and a label between them.
const paintWaveform = (painter: Painter, scene: WaveformScene) => {
  const { context, ratio, width, height, colors } = painter;
  const top = rulerHeight * ratio;
  const laneHeight = (height - top) / Math.max(1, scene.lanes.length);
  const labels = scene.lanes.length === 2 ? ["L", "R"] : [];
  scene.lanes.forEach((peaks, index) => {
    const laneTop = top + index * laneHeight;
    paintLane(painter, scene, { peaks, top: laneTop, height: laneHeight });
    context.fillStyle = colors.line;
    if (index > 0) context.fillRect(0, laneTop, width, ratio);
    const label = labels[index];
    context.fillStyle = colors.label;
    if (label) context.fillText(label, 4 * ratio, laneTop + 12 * ratio);
  });
};

export default paintWaveform;
