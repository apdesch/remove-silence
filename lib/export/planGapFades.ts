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

// Each fade's length: half the 4-frame crossfade of a ripple export, so
// every cut fades the same way (#135).
const fadeFrames = 2;

// A gap too short for its fades keeps today's plain mute.
const hasRoom = (removed: Removed) => {
  if (removed.end === null) return true;
  const fades = Number(removed.fadesOut) + Number(removed.fadesIn);
  return removed.end - removed.start >= fades * fadeFrames;
};

// The silent middle, in frames: after the fade out, before the fade in.
const findMute = (removed: Removed) => {
  const out = removed.fadesOut ? fadeFrames : 0;
  const start = removed.start + out;
  if (removed.end === null) return { start, end: null };
  const into = removed.fadesIn ? fadeFrames : 0;
  return { start, end: removed.end - into };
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
// first 2 frames and back in over its last 2, so the cut never clicks and the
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
