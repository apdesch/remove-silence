import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Sequence } from "@/lib/timeline/buildSequence";

import buildSequence from "@/lib/timeline/buildSequence";

import toSteadyRate from "./toSteadyRate";

type VideoEdit = Readonly<{
  media: UploadedMedia;
  sequence: Sequence;
  sourceFrames: number;
}>;

// The frame nearest the same moment at another rate.
const retime = (frame: number, from: FrameRate, to: FrameRate) => {
  const ticks = frame * from.denominator * to.numerator;
  return Math.round(ticks / (from.numerator * to.denominator));
};

// Editors play only standard rates: Resolve plays a 27.01 fps timeline at
// 24, slowing the speech. So an edit counted at a varying rate's average is
// counted again at a standard one; each edge moves half a frame at most.
const toSteadyEdit = (edit: VideoEdit): VideoEdit => {
  const { media, sequence } = edit;
  const { video } = media.info;
  if (!video?.isVariableFrameRate) return edit;
  const rate = toSteadyRate(video);
  const move = (frame: number) => retime(frame, video.frameRate, rate);
  const moved = sequence.clips.map(({ sourceStart, sourceEnd }) => {
    return { start: move(sourceStart), end: move(sourceEnd) };
  });
  const kept = moved.filter(({ start, end }) => end > start);
  const sourceFrames = move(edit.sourceFrames);
  const info = { ...media.info, video: { ...video, frameRate: rate } };
  return {
    media: { ...media, info },
    sequence: buildSequence(kept, sourceFrames, sequence.mode),
    sourceFrames,
  };
};

export type { VideoEdit };
export default toSteadyEdit;
