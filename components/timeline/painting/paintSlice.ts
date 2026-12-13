import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Sequence, SequenceClip } from "@/lib/timeline/buildSequence";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import type { SampleWindow } from "@/components/player/useSampleWindow";
import type { Painter } from "./createPainter";

import analysisSampleRate from "@/lib/analysis/analysisSampleRate";
import tapeSampleRate from "@/lib/tape/tapeSampleRate";
import findSilentColumns from "@/lib/waveform/findSilentColumns";
import getColumnSpan from "@/lib/waveform/getColumnSpan";
import getWaveformColumns from "@/lib/waveform/getWaveformColumns";
import readSampleColumns from "@/lib/waveform/readSampleColumns";

// The scrub audio behind the view, used once a column covers less than
// the finest peak level (DECISIONS #130).
type ExactSamples = Readonly<{
  samples: SampleWindow;
  samplesPerFrame: number;
}>;

type WaveformScene = Readonly<{
  exact: ExactSamples | null;
  lanes: readonly (readonly PeakLevel[])[];
  silences: readonly FrameRange[] | null;
  sequence: Sequence;
  framesPerSecond: number;
  view: TimelineView;
  pixelsPerFrame: number;
}>;

type Lane = Readonly<{
  index: number;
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

type ColumnRange = Readonly<{
  first: number;
  count: number;
  framesPerColumn: number;
}>;

// The finest peak pair covers 5 ms, a 200th of a second.
const finestPeakSeconds = 0.005;

const readExactColumns = (
  exact: ExactSamples,
  lane: Lane,
  range: ColumnRange,
) => {
  const samples = exact.samples.lanes[lane.index];
  const samplesPerColumn = range.framesPerColumn * exact.samplesPerFrame;
  const isFine = samplesPerColumn < finestPeakSeconds * tapeSampleRate;
  if (!samples || !isFine) return null;
  const columnStart = range.first * samplesPerColumn;
  const grid = {
    start: columnStart - exact.samples.start,
    samplesPerColumn,
    endsFile: exact.samples.endsFile,
  };
  return readSampleColumns(samples, grid, range.count);
};

// The audio itself when zoomed in past the peak levels and its samples are
// in, else the peak levels. Placed by time, never stretched to the file's
// length: a video's sound can be longer or shorter than its picture.
const readColumns = (scene: WaveformScene, lane: Lane, range: ColumnRange) => {
  const exact = scene.exact && readExactColumns(scene.exact, lane, range);
  if (exact) return exact;
  const samplesPerFrame = analysisSampleRate / scene.framesPerSecond;
  return getWaveformColumns(lane.peaks, range.count, {
    firstColumn: range.first,
    samplesPerColumn: range.framesPerColumn * samplesPerFrame,
  });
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
  const { minimums, maximums } = readColumns(scene, part.lane, {
    first: span.first,
    count,
    framesPerColumn,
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
  // Filled to the center line, so zoomed in to single waves the shape
  // stays filled instead of thinning to a line (DECISIONS #130).
  columns.maximums.forEach((maximum, column) => {
    const x = origin + columns.first + column;
    const top = Math.max(maximum, 0);
    const bottom = Math.min(columns.minimums[column] ?? 0, 0);
    const spread = (top - bottom) * half;
    const path = columns.silent[column] ? paths.silent : paths.wave;
    path.rect(x, middle - top * half, 1, Math.max(ratio, spread));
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
