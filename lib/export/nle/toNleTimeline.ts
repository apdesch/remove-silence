import type { UploadedMedia } from "@/lib/media/uploadMedia";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Sequence } from "@/lib/timeline/buildSequence";
import toAudioFrames from "./toAudioFrames";

type NleClip = Readonly<{
  sourceIn: number;
  sourceOut: number;
  recordIn: number;
}>;
type NleTimeline = Readonly<{
  name: string;
  fileName: string;
  rate: FrameRate;
  isDropFrame: boolean;
  startFrame: number;
  sourceFrames: number;
  recordFrames: number;
  clips: readonly NleClip[];
  video: Readonly<{ width: number; height: number }> | null;
  channels: number;
}>;

const toBaseName = (fileName: string) => {
  return fileName.replace(/\.[^.]*$/, "") || fileName;
};

const toNleClips = (sequence: Sequence): readonly NleClip[] => {
  return sequence.clips.map((clip) => ({
    sourceIn: clip.sourceStart,
    sourceOut: clip.sourceEnd,
    recordIn: clip.sequenceStart,
  }));
};

// A video's own timebase and frames, placed as the sequence places them.
const toVideoFrames = (
  media: UploadedMedia,
  sequence: Sequence,
  sourceFrames: number,
) => {
  const { rate, isDropFrame, startFrame } = getPlaybackTimebase(media.info);
  return {
    rate,
    isDropFrame,
    startFrame,
    sourceFrames,
    recordFrames: sequence.totalFrames,
    clips: toNleClips(sequence),
  };
};

// What every editor export describes: the original file, its timebase and
// start timecode, and the clips in frames. Record positions come from the
// sequence: back to back for ripple, at their source place with gaps. A
// video keeps its own rate and start timecode; audio, which has neither,
// goes on a 29.97 drop-frame timeline (toAudioFrames).
const toNleTimeline = (
  media: UploadedMedia,
  sequence: Sequence,
  sourceFrames: number,
): NleTimeline => {
  const { video } = media.info;
  const frames = video
    ? toVideoFrames(media, sequence, sourceFrames)
    : toAudioFrames(sequence, sourceFrames);
  return {
    name: toBaseName(media.fileName),
    fileName: media.fileName,
    ...frames,
    video: video && { width: video.width, height: video.height },
    channels: media.info.audio.channels,
  };
};

export type { NleClip, NleTimeline };
export default toNleTimeline;
