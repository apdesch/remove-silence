import { useContext } from "react";

import type { FC } from "react";
import type { UploadedVideo } from "@/lib/media/uploadMedia";
import type { CopyStatus } from "./usePlaybackCopy";

import describeVideoCodec from "@/lib/media/playback/describeVideoCodec";

import UploadStepsContext from "@/components/media/UploadStepsContext";
import ProgressBar from "@/components/ui/ProgressBar";
import StepNumber from "@/components/ui/StepNumber";

type PlaybackCopyMessageProps = {
  video: UploadedVideo;
  status: CopyStatus | null;
  onCancel: () => void;
  onRetry: () => void;
};

// The upload notice's look, so the viewer doesn't change between the upload
// and the copy; it turns black only when the video is ready.
const messageClassName = "absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground";
const buttonClassName = "inline-flex h-8 items-center rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";

// After a stepped upload the copy is the bar's second half.
const toOverall = (progress: number, isStepped: boolean) => {
  return isStepped ? 0.5 + progress / 2 : progress;
};

const PlaybackCopyMessage: FC<PlaybackCopyMessageProps> = ({
  video,
  status,
  onCancel,
  onRetry,
}) => {
  const isStepped = useContext(UploadStepsContext);
  const state = status?.state;
  const hasFailed = state === "failed" || state === "canceled";
  return (
    <div role="status" className={messageClassName}>
      {hasFailed && (
        <>
          <p className="max-w-full font-medium text-foreground">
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
          <p className="max-w-full font-medium text-foreground">
            {isStepped && <StepNumber step={2} />}
            Making a playback copy…
          </p>
          <ProgressBar
            label="Playback copy progress"
            fraction={toOverall(status?.progress ?? 0, isStepped)}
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
