import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Sequence } from "@/lib/timeline/buildSequence";
import type { EditorFrameRate } from "./editorFrameRates";
import type { VideoEdit } from "./toSteadyEdit";

import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";

import toAudioFrames from "./toAudioFrames";
import toEditorRate from "./toEditorRate";
import toSteadyEdit from "./toSteadyEdit";

type NleClip = Readonly<{
  sourceIn: number;
  sourceOut: number;
  recordIn: number;
}>;

type NleOptions = Readonly<{
  sourceFrames: number;
  // The timeline rate for an audio file, which has none of its own.
  editorRate: EditorFrameRate;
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
  // The file's own audio sample rate, stated wherever a format asks.
  sampleRate: number;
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

// A video's own timebase (as the standard rate editors know) and frames,
// placed as the sequence places them.
const toVideoFrames = (edit: VideoEdit) => {
  const { media, sequence, sourceFrames } = toSteadyEdit(edit);
  const { rate, isDropFrame, startFrame } = getPlaybackTimebase(media.info);
  return {
    rate: toEditorRate(rate),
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
// goes on the chosen editor rate from its Broadcast Wave start or zero.
const toNleTimeline = (
  media: UploadedMedia,
  sequence: Sequence,
  options: NleOptions,
): NleTimeline => {
  const { video, audio, timeReference } = media.info;
  const { sourceFrames, editorRate } = options;
  const target = { editorRate, timeReference, sampleRate: audio.sampleRate };
  const frames = video
    ? toVideoFrames({ media, sequence, sourceFrames })
    : toAudioFrames(sequence, sourceFrames, target);
  return {
    name: toBaseName(media.fileName),
    fileName: media.fileName,
    ...frames,
    video: video && { width: video.width, height: video.height },
    channels: media.info.audio.channels,
    sampleRate: audio.sampleRate,
  };
};

export type { NleClip, NleTimeline };
export default toNleTimeline;
