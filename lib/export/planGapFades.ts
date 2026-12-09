import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { AudioTiming } from "./planCrossfades";

import sampleAtFrameStart from "./sampleAtFrameStart";

type GapRole = "kept" | "mute" | "fadeOut" | "fadeIn";
// One stretch of the audio, in order; the last runs to the file's end.
type GapSegment = Readonly<{ role: GapRole; end: number | null }>;

type Removed = Readonly<{
  start: number;
  end: number | null;
  fadesOut: boolean;
  fadesIn: boolean;
}>;

const segment = (role: GapRole, end: number | null): GapSegment => {
  return { role, end };
};

// Every removed stretch: the head fades only in (to the first clip), the
// tail only out (from the last), every gap between clips both ways.
const listRemoved = (kept: readonly FrameRange[]): Removed[] => {
  const between = kept.map((range, index) => {
    const start = kept[index - 1]?.end ?? 0;
    return {
      start,
      end: range.start,
      fadesOut: index > 0,
      fadesIn: true,
    };
  });
  const last = kept.at(-1)?.end ?? 0;
  const tail = {
    start: last,
    end: null,
    fadesOut: true,
    fadesIn: false,
  };
  return [...between, tail].filter((removed) => removed.end !== removed.start);
};

// A gap too short for its fades keeps today's plain mute.
const hasRoom = (removed: Removed) => {
  if (removed.end === null) return true;
  const fades = Number(removed.fadesOut) + Number(removed.fadesIn);
  return removed.end - removed.start >= fades;
};

// The silent middle, in frames: after the fade out, before the fade in.
const findMute = (removed: Removed) => {
  const start = removed.fadesOut ? removed.start + 1 : removed.start;
  if (removed.end === null) return { start, end: null };
  return { start, end: removed.fadesIn ? removed.end - 1 : removed.end };
};

const toGapSegments = (
  removed: Removed,
  sample: (frame: number) => number,
): GapSegment[] => {
  const toSample = (frame: number | null) => {
    return frame === null ? null : sample(frame);
  };
  const end = toSample(removed.end);
  if (!hasRoom(removed)) return [segment("mute", end)];
  const mute = findMute(removed);
  const fadeOut = segment("fadeOut", sample(mute.start));
  const fadeIn = segment("fadeIn", end);
  return [
    ...(removed.fadesOut ? [fadeOut] : []),
    // A gap of exactly its fades has no silent middle.
    ...(mute.end === mute.start ? [] : [segment("mute", toSample(mute.end))]),
    ...(removed.fadesIn ? [fadeIn] : []),
  ];
};

// Leave gaps with fades (#4): the removed audio fades out over the gap's
// first frame and back in over its last, so the cut never clicks and the
// kept audio is untouched. Edges land on each frame's first sample.
const planGapFades = (
  kept: readonly FrameRange[],
  timing: AudioTiming,
): GapSegment[] => {
  const sample = (frame: number) => {
    return sampleAtFrameStart(frame, timing.rate, timing.sampleRate);
  };
  const removed = listRemoved(kept);
  const keptSegments = kept.map((range) => ({
    start: range.start,
    segments: [segment("kept", sample(range.end))],
  }));
  const removedSegments = removed.map((stretch) => ({
    start: stretch.start,
    segments: toGapSegments(stretch, sample),
  }));
  return [...keptSegments, ...removedSegments]
    .toSorted((first, second) => first.start - second.start)
    .flatMap(({ segments }) => segments);
};

export type { GapRole, GapSegment };
export default planGapFades;
