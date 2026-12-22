import type { Painter } from "./createPainter";
import type { WaveformScene } from "./paintLane";

import paintLane from "./paintLane";
import rulerHeight from "./rulerHeight";

const paintWaveform = (painter: Painter, scene: WaveformScene) => {
  const { context, ratio, width, height, colors } = painter;
  const top = rulerHeight * ratio;
  const laneHeight = (height - top) / Math.max(1, scene.lanes.length);
  scene.lanes.forEach((peaks, index) => {
    const laneTop = top + index * laneHeight;
    const lane = {
      index,
      peaks,
      top: laneTop,
      height: laneHeight,
    };
    paintLane(painter, scene, lane);
    context.fillStyle = colors.line;
    if (index > 0) context.fillRect(0, laneTop, width, ratio);
  });
};

export default paintWaveform;
