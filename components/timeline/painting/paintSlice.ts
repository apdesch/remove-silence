import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Sequence, SequenceClip } from "@/lib/timeline/buildSequence";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import type { Painter } from "./createPainter";

import findSilentColumns from "@/lib/waveform/findSilentColumns";
import getColumnSpan from "@/lib/waveform/getColumnSpan";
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

type SlicePart = Readonly<{ lane: Lane; clip: SequenceClip }>;
type ColumnPaths = Readonly<{ wave: Path2D; silent: Path2D }>;

type SliceColumns = Readonly<{
  first: number;
  minimums: Float32Array;
  maximums: Float32Array;
  silent: Uint8Array;
}>;

// Where column 0 of the clip's source would sit, in whole device px from the
// view's left, and the lane's center line and half height. Rounding once
// for the clip moves every column together, so none shimmers while
// scrolling.
const clipLayout = (scene: WaveformScene, part: SlicePart, ratio: number) => {
  const { lane, clip } = part;
  const offset = clip.sequenceStart - clip.sourceStart - scene.view.firstFrame;
  return {
    origin: Math.round(offset * scene.pixelsPerFrame * ratio),
    middle: lane.top + lane.height / 2,
    half: lane.height / 2 - 3 * ratio,
  };
};

// One column per device pixel, drawn edge to edge, so each column's minimum
// and maximum join into one continuous shape, the way editors and DAWs draw
// audio.
const readSliceColumns = (
  scene: WaveformScene,
  part: SlicePart,
  ratio: number,
): SliceColumns | null => {
  const framesPerColumn = 1 / (scene.pixelsPerFrame * ratio);
  const span = getColumnSpan(part.clip, scene.view, framesPerColumn);
  if (!span) return null;
  const count = span.end - span.first;
  const { minimums, maximums } = getWaveformColumns(part.lane.peaks, count, {
    firstColumn: span.first,
    columnShare: framesPerColumn / scene.sourceFrames,
  });
  const silences = scene.silences ?? [];
  const range = { first: span.first, count, framesPerColumn };
  const silent = findSilentColumns(silences, range);
  return {
    first: span.first,
    minimums,
    maximums,
    silent,
  };
};

// Columns are gathered into one path per color and filled twice, instead of
// a color change and a fill for each of thousands of columns.
const traceColumns = (
  scene: WaveformScene,
  part: SlicePart,
  ratio: number,
) => {
  const paths: ColumnPaths = { wave: new Path2D(), silent: new Path2D() };
  const columns = readSliceColumns(scene, part, ratio);
  if (!columns) return paths;
  const { origin, middle, half } = clipLayout(scene, part, ratio);
  columns.maximums.forEach((maximum, column) => {
    const x = origin + columns.first + column;
    const spread = (maximum - (columns.minimums[column] ?? 0)) * half;
    const path = columns.silent[column] ? paths.silent : paths.wave;
    path.rect(x, middle - maximum * half, 1, Math.max(ratio, spread));
  });
  return paths;
};

const paintSlice = (
  painter: Painter,
  scene: WaveformScene,
  part: SlicePart,
) => {
  const { context, colors } = painter;
  const paths = traceColumns(scene, part, painter.ratio);
  context.fillStyle = colors.wave;
  context.fill(paths.wave);
  context.fillStyle = colors.silent;
  context.fill(paths.silent);
};

export type { Lane, WaveformScene };
export default paintSlice;
