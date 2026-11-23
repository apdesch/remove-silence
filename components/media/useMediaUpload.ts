import { useState } from "react";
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
  if (result.ok) return { status: "ready", media: result.media };
  return { status: "failed", message: result.message };
};

const useMediaUpload = () => {
  const [uploadState, setUploadState] = useState<UploadState>(idle);

  const discardCurrent = () => {
    if (uploadState.status === "ready") deleteMedia(uploadState.media.id);
  };

  // A new file replaces the open one, whose upload is cleaned up.
  const upload = async (file: File) => {
    discardCurrent();
    const showProgress = (progress: number) => {
      setUploadState({ status: "uploading", fileName: file.name, progress });
    };
    showProgress(0);
    setUploadState(toFinalState(await uploadMedia(file, showProgress)));
  };

  const close = () => {
    discardCurrent();
    setUploadState(idle);
  };

  return { uploadState, upload, close };
};

export type { UploadState };
export default useMediaUpload;
