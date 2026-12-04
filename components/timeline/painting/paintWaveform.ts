import type { Painter } from "./createPainter";
import type { Lane, WaveformScene } from "./paintSlice";

import paintSlice from "./paintSlice";
import rulerHeight from "./rulerHeight";

const paintLane = (painter: Painter, scene: WaveformScene, lane: Lane) => {
  const { clips } = scene.sequence;
  for (const clip of clips) paintSlice(painter, scene, { lane, clip });
};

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
