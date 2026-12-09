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
