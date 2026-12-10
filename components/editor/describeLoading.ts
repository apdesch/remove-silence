import type { FileLoad } from "@/components/media/useMediaUpload";
import type { MediaPlayback } from "@/components/player/useMediaPlayback";
import type { ProgressNoticeProps } from "@/components/ui/ProgressNotice";

import describeVideoCodec from "@/lib/media/playback/describeVideoCodec";

type Notice = Omit<ProgressNoticeProps, "onCancel">;
type UploadingLoad = Extract<FileLoad, { status: "uploading" }>;
type StoredLoad = Extract<FileLoad, { status: "ready" }>;

const steppedNote = "This browser can’t play this video, so a playback copy "
  + "follows.";

const describeUpload = (load: UploadingLoad): Notice => {
  return {
    title: `Uploading ${load.fileName}…`,
    step: { number: 1, total: load.isStepped ? 3 : 2 },
    label: "Upload progress",
    fraction: load.progress,
    note: load.isStepped ? steppedNote : null,
  };
};

const describeCopy = (load: StoredLoad, playback: MediaPlayback): Notice => {
  const { video } = load.media.info;
  const codec = video && describeVideoCodec(video);
  return {
    title: "Making a playback copy…",
    step: load.isStepped ? { number: 2, total: 3 } : null,
    label: "Playback copy progress",
    fraction: playback.copy.status?.progress ?? 0,
    note: codec && `This browser can’t play ${codec} video.`,
  };
};

// The last step: third after a planned playback copy, second without one.
// A copy the count didn't expect leaves this step uncounted too.
const pickAudioStep = (isStepped: boolean, hasCopy: boolean) => {
  if (isStepped) return { number: 3, total: 3 };
  return hasCopy ? null : { number: 2, total: 2 };
};

const describeAudio = (load: StoredLoad, playback: MediaPlayback): Notice => {
  return {
    title: "Preparing audio…",
    step: pickAudioStep(load.isStepped, playback.isUnplayable),
    label: "Preparing audio progress",
    fraction: playback.audioProgress,
    note: null,
  };
};

// What the loading notice says at each step (DESIGN_SPEC §8 and §10).
const describeLoading = (load: FileLoad, playback: MediaPlayback): Notice => {
  if (load.status === "uploading") return describeUpload(load);
  if (playback.loading === "copy") return describeCopy(load, playback);
  return describeAudio(load, playback);
};

export default describeLoading;
