import { useRef, useState } from "react";
import deleteMedia from "@/lib/media/deleteMedia";
import uploadMedia, {
  type UploadedMedia,
  type UploadResult,
} from "@/lib/media/uploadMedia";

type UploadState =
  | { status: "idle" }
  | { status: "uploading"; fileName: string; progress: number }
  | { status: "ready"; media: UploadedMedia }
  | { status: "failed"; message: string };

const idle: UploadState = { status: "idle" };

const toFinalState = (result: UploadResult): UploadState => {
  const { status } = result;
  if (status === "stored") return { status: "ready", media: result.media };
  if (result.status === "failed") return result;
  return idle;
};

const discardReady = (state: UploadState) => {
  if (state.status === "ready") deleteMedia(state.media.id);
};

// Only the newest upload may set the state: starting another, closing or
// cancelling stops the running one, and its late answer is ignored.
const useUploadController = () => {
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

const useMediaUpload = () => {
  const [uploadState, setUploadState] = useState<UploadState>(idle);
  const controller = useUploadController();

  const upload = async (file: File) => {
    discardReady(uploadState);
    const running = controller.start();
    const showProgress = (progress: number) => {
      setUploadState({ status: "uploading", fileName: file.name, progress });
    };
    showProgress(0);
    const result = await uploadMedia(file, showProgress, running.signal);
    if (controller.isCurrent(running)) setUploadState(toFinalState(result));
  };

  const close = () => {
    controller.stop();
    discardReady(uploadState);
    setUploadState(idle);
  };

  return { uploadState, upload, close };
};

export type { UploadState };
export default useMediaUpload;
