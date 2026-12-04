import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Sequence, SequenceClip } from "@/lib/timeline/buildSequence";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import type { BarSpan } from "@/lib/waveform/getBarSpan";
import type { Painter } from "./createPainter";

import findSilentBars from "@/lib/waveform/findSilentBars";
import getBarSpan from "@/lib/waveform/getBarSpan";
import getWaveformColumns from "@/lib/waveform/getWaveformColumns";

type WaveformScene = Readonly<{
  lanes: readonly (readonly PeakLevel[])[];
  silences: readonly FrameRange[] | null;
  sequence: Sequence;
  sourceFrames: number;
  view: TimelineView;
  pixelsPerFrame: number;
}>;
type Lane = Readonly<{
  peaks: readonly PeakLevel[];
  top: number;
  height: number;
}>;

const barWidth = 2;
const barStep = 3;

type SlicePart = Readonly<{ lane: Lane; clip: SequenceClip }>;
type BarPaths = Readonly<{ wave: Path2D; silent: Path2D }>;

const readBars = (scene: WaveformScene, lane: Lane, span: BarSpan) => {
  const framesPerBar = barStep / scene.pixelsPerFrame;
  return getWaveformColumns(lane.peaks, span.end - span.first, {
    firstColumn: span.first,
    columnShare: framesPerBar / scene.sourceFrames,
  });
};

// Where bar 0 of the clip's source would sit, in whole device px from the
// view's left, and the lane's center line and half height. Rounding once
// for the clip moves every bar together, so none shimmers while scrolling.
const clipLayout = (scene: WaveformScene, part: SlicePart, ratio: number) => {
  const { lane, clip } = part;
  const offset = clip.sequenceStart - clip.sourceStart - scene.view.firstFrame;
  return {
    origin: Math.round(offset * scene.pixelsPerFrame * ratio),
    middle: lane.top + lane.height / 2,
    half: lane.height / 2 - 3 * ratio,
  };
};

type SliceBars = Readonly<{
  first: number;
  minimums: Float32Array;
  maximums: Float32Array;
  silent: Uint8Array;
}>;

const readSliceBars = (
  scene: WaveformScene,
  part: SlicePart,
): SliceBars | null => {
  const framesPerBar = barStep / scene.pixelsPerFrame;
  const span = getBarSpan(part.clip, scene.view, framesPerBar);
  if (!span) return null;
  const { minimums, maximums } = readBars(scene, part.lane, span);
  const silent = findSilentBars(scene.silences ?? [], {
    first: span.first,
    count: span.end - span.first,
    framesPerBar,
  });
  return {
    first: span.first,
    minimums,
    maximums,
    silent,
  };
};

// Bars are gathered into one path per color and filled twice, instead of
// a color change and a fill for each of hundreds of bars.
const traceBars = (scene: WaveformScene, part: SlicePart, ratio: number) => {
  const paths: BarPaths = { wave: new Path2D(), silent: new Path2D() };
  const bars = readSliceBars(scene, part);
  if (!bars) return paths;
  const { origin, middle, half } = clipLayout(scene, part, ratio);
  const width = barWidth * ratio;
  bars.maximums.forEach((maximum, column) => {
    const x = origin + Math.round((bars.first + column) * barStep * ratio);
    const spread = (maximum - (bars.minimums[column] ?? 0)) * half;
    const path = bars.silent[column] ? paths.silent : paths.wave;
    path.rect(x, middle - maximum * half, width, Math.max(ratio, spread));
  });
  return paths;
};

const paintSlice = (
  painter: Painter,
  scene: WaveformScene,
  part: SlicePart,
) => {
  const { context, colors } = painter;
  const paths = traceBars(scene, part, painter.ratio);
  context.fillStyle = colors.wave;
  context.fill(paths.wave);
  context.fillStyle = colors.silent;
  context.fill(paths.silent);
};

export type { Lane, WaveformScene };
export default paintSlice;
