import { useState } from "react";
import uploadMedia, {
  type UploadedMedia,
  type UploadResult,
} from "@/lib/media/uploadMedia";

type UploadState =
  | { status: "idle" }
  | { status: "uploading"; fileName: string; progress: number }
  | { status: "ready"; media: UploadedMedia }
  | { status: "failed"; message: string };

const toFinalState = (result: UploadResult): UploadState => {
  if (result.ok) return { status: "ready", media: result.media };
  return { status: "failed", message: result.message };
};

const useMediaUpload = () => {
  const [uploadState, setUploadState] = useState<UploadState>({
    status: "idle",
  });

  const upload = async (file: File) => {
    const showProgress = (progress: number) => {
      setUploadState({ status: "uploading", fileName: file.name, progress });
    };
    showProgress(0);
    setUploadState(toFinalState(await uploadMedia(file, showProgress)));
  };

  return { uploadState, upload };
};

export type { UploadState };
export default useMediaUpload;
