import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Sequence, SequenceClip } from "@/lib/timeline/buildSequence";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import getBarSpan, { type BarSpan } from "@/lib/waveform/getBarSpan";
import getWaveformColumns from "@/lib/waveform/getWaveformColumns";
import type { Painter } from "./createPainter";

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

const isInRanges = (ranges: readonly FrameRange[] | null, frame: number) => {
  return (ranges ?? []).some((range) => {
    return frame >= range.start && frame < range.end;
  });
};

const barWidth = 2;
const barStep = 3;

type SlicePart = Readonly<{ lane: Lane; clip: SequenceClip }>;
type Bar = Readonly<{
  x: number;
  top: number;
  height: number;
  isSilent: boolean;
}>;

const readBars = (scene: WaveformScene, lane: Lane, span: BarSpan) => {
  const framesPerBar = barStep / scene.pixelsPerFrame;
  return getWaveformColumns(lane.peaks, span.end - span.first, {
    firstColumn: span.first,
    columnShare: framesPerBar / scene.sourceFrames,
  });
};

// Where bar 0 of the clip's source would sit, in whole device px from the
// view's left, and the lane's centre line and half height. Rounding once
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

const paintBar = (painter: Painter, bar: Bar) => {
  const { context, ratio, colors } = painter;
  context.fillStyle = bar.isSilent ? colors.silent : colors.wave;
  const height = Math.max(ratio, bar.height);
  context.fillRect(bar.x, bar.top, barWidth * ratio, height);
};

const paintSlice = (
  painter: Painter,
  scene: WaveformScene,
  part: SlicePart,
) => {
  const framesPerBar = barStep / scene.pixelsPerFrame;
  const span = getBarSpan(part.clip, scene.view, framesPerBar);
  if (!span) return;
  const { minimums, maximums } = readBars(scene, part.lane, span);
  const { origin, middle, half } = clipLayout(scene, part, painter.ratio);
  maximums.forEach((maximum, column) => {
    const bar = span.first + column;
    paintBar(painter, {
      x: origin + Math.round(bar * barStep * painter.ratio),
      top: middle - maximum * half,
      height: (maximum - (minimums[column] ?? 0)) * half,
      isSilent: isInRanges(scene.silences, bar * framesPerBar),
    });
  });
};

export type { Lane, WaveformScene };
export default paintSlice;
