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

// An audio crossfade, from its first record frame, over a cut.
type NleCrossfade = Readonly<{ start: number; frames: number }>;

type NleOptions = Readonly<{
  sourceFrames: number;
  // The timeline rate for an audio file, which has none of its own.
  editorRate: EditorFrameRate;
  fades: boolean;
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
  crossfades: readonly NleCrossfade[];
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

// Each clip keeps at least one frame of its own between its two
// crossfades, which reach two frames into it.
const isBlendable = (clip: NleClip) => clip.sourceOut - clip.sourceIn >= 5;

// Two clips meet over a removed part: not at a gap, and not at a split,
// where the sound runs on unbroken.
const isCut = (before: NleClip, after: NleClip) => {
  const end = before.recordIn + before.sourceOut - before.sourceIn;
  return end === after.recordIn && before.sourceOut !== after.sourceIn;
};

// A 4-frame crossfade centered on each cut: Final Cut takes nothing
// shorter (#135), and every editor gets the same one.
const toCrossfades = (clips: readonly NleClip[]): NleCrossfade[] => {
  return clips.slice(1).flatMap((after, index) => {
    const before = clips[index];
    if (!before || !isCut(before, after)) return [];
    if (!isBlendable(before) || !isBlendable(after)) return [];
    return [{ start: after.recordIn - 2, frames: 4 }];
  });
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
    crossfades: options.fades ? toCrossfades(frames.clips) : [],
    video: video && { width: video.width, height: video.height },
    channels: media.info.audio.channels,
    sampleRate: audio.sampleRate,
  };
};

export type { NleClip, NleCrossfade, NleTimeline };
export default toNleTimeline;
