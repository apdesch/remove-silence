import { useState } from "react";
import uploadMedia, { type UploadedMedia } from "@/lib/media/uploadMedia";

type UploadState =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "uploading"; fileName: string; progress: number }>
  | Readonly<{ status: "ready"; media: UploadedMedia }>
  | Readonly<{ status: "failed"; message: string }>;

const IDLE: UploadState = { status: "idle" };

const toFinalState = (
  result: Awaited<ReturnType<typeof uploadMedia>>
): UploadState => {
  if (result.ok) {
    return {
      status: "ready",
      media: result.media
    };
  }
  return {
    status: "failed",
    message: result.message
  };
};

const useMediaUpload = () => {
  const [state, setState] = useState<UploadState>(IDLE);
  const upload = async (file: File) => {
    const showProgress = (progress: number) => {
      setState({
        status: "uploading",
        fileName: file.name,
        progress
      });
    };
    showProgress(0);
    setState(toFinalState(await uploadMedia(file, showProgress)));
  };
  return {
    state,
    upload
  };
};

export type { UploadState };
export default useMediaUpload;
