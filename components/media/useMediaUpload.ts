import { useRef, useState } from "react";

import type { UploadedMedia, UploadResult } from "@/lib/media/uploadMedia";

import deleteMedia from "@/lib/media/deleteMedia";
import describeVendorFormat from "@/lib/media/describeVendorFormat";
import uploadMedia from "@/lib/media/uploadMedia";

import checkLocalPlayback from "./checkLocalPlayback";

// isStepped: the browser couldn't play the file, so a playback copy will
// likely follow and the load has three steps, not two. isNoAudio: a video
// with no sound, which gets a dialog instead of a line.
// loadId: the same from the upload until the file closes, so the loading
// notice and its Cancel button stay one element from step to step.
type UploadState =
  | { status: "idle" }
  | {
    status: "uploading";
    loadId: number;
    fileName: string;
    progress: number;
    isStepped: boolean;
  }
  | {
    status: "ready";
    loadId: number;
    media: UploadedMedia;
    isStepped: boolean;
  }
  | { status: "failed"; message: string; isNoAudio: boolean };

const idle: UploadState = { status: "idle" };

type Load = Readonly<{ loadId: number; isStepped: boolean }>;

const toFinalState = (result: UploadResult, load: Load): UploadState => {
  if (result.status === "failed") return result;
  if (result.status !== "stored") return idle;
  return { status: "ready", media: result.media, ...load };
};

const failedWith = (message: string): UploadState => {
  return { status: "failed", message, isNoAudio: false };
};

const discardReady = (state: UploadState) => {
  if (state.status === "ready") deleteMedia(state.media.id);
};

// Only the newest upload may set the state: starting another, closing or
// canceling stops the running one, and its late answer is ignored.
type Started = Readonly<{ controller: AbortController; loadId: number }>;

type UploadController = Readonly<{
  start: () => Started;
  stop: () => void;
  isCurrent: (controller: AbortController) => boolean;
}>;

const useUploadController = (): UploadController => {
  const current = useRef<AbortController | null>(null);
  const loadCount = useRef(0);
  const start = () => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    loadCount.current += 1;
    return { controller, loadId: loadCount.current };
  };
  const stop = () => {
    current.current?.abort();
    current.current = null;
  };
  const isCurrent = (controller: AbortController) => {
    return current.current === controller;
  };
  return { start, stop, isCurrent };
};

type UploadRun = Readonly<{
  file: File;
  uploads: UploadController;
  setUploadState: (state: UploadState) => void;
}>;

const runUpload = async ({ file, uploads, setUploadState }: UploadRun) => {
  const { controller, loadId } = uploads.start();
  const isStepped = await checkLocalPlayback(file) === "needs-copy";
  if (!uploads.isCurrent(controller)) return;
  const load = { loadId, isStepped };
  const fileName = file.name;
  const showProgress = (progress: number) => {
    setUploadState({
      status: "uploading",
      fileName,
      progress,
      ...load,
    });
  };
  showProgress(0);
  const result = await uploadMedia(file, showProgress, controller.signal);
  const final = toFinalState(result, load);
  if (uploads.isCurrent(controller)) setUploadState(final);
};

// Camera raw that ffmpeg can't read fails before a long upload starts.
const useMediaUpload = () => {
  const [uploadState, setUploadState] = useState<UploadState>(idle);
  const controller = useUploadController();
  const close = () => {
    controller.stop();
    discardReady(uploadState);
    setUploadState(idle);
  };
  const upload = async (file: File) => {
    const vendorMessage = describeVendorFormat(file.name);
    close();
    if (vendorMessage) return setUploadState(failedWith(vendorMessage));
    await runUpload({ file, uploads: controller, setUploadState });
  };

  return { uploadState, upload, close };
};

// A file on its way in, or open.
type FileLoad = Extract<UploadState, { loadId: number }>;

export type { FileLoad, UploadState };
export default useMediaUpload;
