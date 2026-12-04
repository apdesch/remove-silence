import { useRef, useState } from "react";

import type { UploadedMedia, UploadResult } from "@/lib/media/uploadMedia";

import deleteMedia from "@/lib/media/deleteMedia";
import describeVendorFormat from "@/lib/media/describeVendorFormat";
import uploadMedia from "@/lib/media/uploadMedia";

import checkLocalPlayback from "./checkLocalPlayback";

// isStepped: the browser couldn't play the file, so a playback copy will
// likely follow and the upload shows as step 1 of 2. isNoAudio: a video
// with no sound, which gets a dialog instead of a line.
type UploadState =
  | { status: "idle" }
  | {
    status: "uploading";
    fileName: string;
    progress: number;
    isStepped: boolean;
  }
  | { status: "ready"; media: UploadedMedia; isStepped: boolean }
  | { status: "failed"; message: string; isNoAudio: boolean };

const idle: UploadState = { status: "idle" };

const toFinalState = (
  result: UploadResult,
  isStepped: boolean,
): UploadState => {
  if (result.status === "failed") return result;
  if (result.status !== "stored") return idle;
  return { status: "ready", media: result.media, isStepped };
};

const failedWith = (message: string): UploadState => {
  return { status: "failed", message, isNoAudio: false };
};

const discardReady = (state: UploadState) => {
  if (state.status === "ready") deleteMedia(state.media.id);
};

// Only the newest upload may set the state: starting another, closing or
// canceling stops the running one, and its late answer is ignored.
type UploadController = Readonly<{
  start: () => AbortController;
  stop: () => void;
  isCurrent: (controller: AbortController) => boolean;
}>;

const useUploadController = (): UploadController => {
  const current = useRef<AbortController | null>(null);
  const start = () => {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    return controller;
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
  const controller = uploads.start();
  const isStepped = await checkLocalPlayback(file) === "needs-copy";
  if (!uploads.isCurrent(controller)) return;
  const showProgress = (progress: number) => {
    setUploadState({
      status: "uploading",
      fileName: file.name,
      progress,
      isStepped,
    });
  };
  showProgress(0);
  const result = await uploadMedia(file, showProgress, controller.signal);
  const final = toFinalState(result, isStepped);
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

export type { UploadState };
export default useMediaUpload;
