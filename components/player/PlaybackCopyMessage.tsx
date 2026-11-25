import type { FC } from "react";
import ProgressBar from "@/components/ui/ProgressBar";
import describeVideoCodec from "@/lib/media/playback/describeVideoCodec";
import type { UploadedVideo } from "@/lib/media/uploadMedia";
import type { CopyStatus } from "./usePlaybackCopy";

type PlaybackCopyMessageProps = {
  video: UploadedVideo;
  status: CopyStatus | null;
  onCancel: () => void;
  onRetry: () => void;
};

const messageClassName = "absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm text-white/80 [&_[role=progressbar]+span]:text-white/70";
const buttonClassName = "inline-flex h-8 items-center rounded-md border border-white/40 px-3 text-sm font-medium text-white hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";

const PlaybackCopyMessage: FC<PlaybackCopyMessageProps> = ({
  video,
  status,
  onCancel,
  onRetry,
}) => {
  const state = status?.state;
  const hasFailed = state === "failed" || state === "cancelled";
  return (
    <div role="status" className={messageClassName}>
      {hasFailed && (
        <>
          <p className="font-medium text-white">
            The playback copy couldn’t be made. Your original file wasn’t
            changed.
          </p>
          <button type="button" onClick={onRetry} className={buttonClassName}>
            Try again
          </button>
        </>
      )}
      {!hasFailed && (
        <>
          <p className="font-medium text-white">Making a playback copy</p>
          <ProgressBar
            label="Playback copy progress"
            fraction={status?.progress ?? 0}
          />
          <p className="text-xs">
            This browser can’t play {describeVideoCodec(video)} video.
          </p>
          <button type="button" onClick={onCancel} className={buttonClassName}>
            Cancel
          </button>
        </>
      )}
    </div>
  );
};

export default PlaybackCopyMessage;
