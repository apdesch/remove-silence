import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Sequence } from "@/lib/timeline/buildSequence";
import type { TimelineView } from "@/lib/timeline/getTimelineView";
import type { Slice } from "@/lib/timeline/visibleSlice";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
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
// A bar and the gap after it, in CSS px.
const barStep = 3;

type SlicePart = Readonly<{ lane: Lane; slice: Slice }>;
type Bar = Readonly<{
  x: number;
  top: number;
  height: number;
  isSilent: boolean;
}>;

// One min/max pair per bar across the slice, read from the file's peaks.
const readSliceColumns = (scene: WaveformScene, part: SlicePart) => {
  const { lane, slice } = part;
  const frames = slice.lastFrame - slice.firstFrame;
  const barCount = Math.floor((frames * scene.pixelsPerFrame) / barStep);
  return getWaveformColumns(lane.peaks, barCount, {
    start: slice.sourceStart / scene.sourceFrames,
    end: (slice.sourceStart + frames) / scene.sourceFrames,
  });
};

// Where the slice starts (CSS px from the view's left) and the lane's
// centre line and half height (device px).
const sliceLayout = (scene: WaveformScene, part: SlicePart, ratio: number) => {
  const { lane, slice } = part;
  return {
    left: (slice.firstFrame - scene.view.firstFrame) * scene.pixelsPerFrame,
    middle: lane.top + lane.height / 2,
    half: lane.height / 2 - 3 * ratio,
  };
};

const paintBar = (painter: Painter, bar: Bar) => {
  const { context, ratio, colors } = painter;
  context.fillStyle = bar.isSilent ? colors.silent : colors.wave;
  context.fillRect(bar.x, bar.top, barWidth * ratio, bar.height);
};

// Mirrored bars for one clip's slice of one lane, at the slice's own
// position; bars inside a silence are paler.
const paintSlice = (
  painter: Painter,
  scene: WaveformScene,
  part: SlicePart,
) => {
  const { slice } = part;
  const columns = readSliceColumns(scene, part);
  const { left, middle, half } = sliceLayout(scene, part, painter.ratio);
  columns.maximums.forEach((maximum, column) => {
    const spread = maximum - (columns.minimums[column] ?? 0);
    const frame = slice.sourceStart + (column * barStep) / scene.pixelsPerFrame;
    paintBar(painter, {
      x: (left + column * barStep) * painter.ratio,
      top: middle - maximum * half,
      height: Math.max(painter.ratio, spread * half),
      isSilent: isInRanges(scene.silences, frame),
    });
  });
};

export type { Lane, WaveformScene };
export default paintSlice;
