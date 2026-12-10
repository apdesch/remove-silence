import type { FC } from "react";
import type { UploadedVideo } from "@/lib/media/uploadMedia";
import type { JobStatus } from "./followJob";

import describeVideoCodec from "@/lib/media/playback/describeVideoCodec";

import NoticePanel from "@/components/ui/NoticePanel";
import ProgressNotice from "@/components/ui/ProgressNotice";

type PlaybackCopyMessageProps = {
  video: UploadedVideo;
  status: JobStatus | null;
  onCancel: () => void;
  onRetry: () => void;
};

const buttonClassName = "inline-flex h-8 items-center rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";

const PlaybackCopyMessage: FC<PlaybackCopyMessageProps> = ({
  video,
  status,
  onCancel,
  onRetry,
}) => {
  const state = status?.state;
  const hasFailed = state === "failed" || state === "canceled";
  return (
    <NoticePanel>
      {hasFailed && (
        <>
          <p
            role="status"
            className="max-w-full font-medium text-foreground"
          >
            The playback copy couldn’t be made. Your original file wasn’t
            changed.
          </p>
          <button type="button" onClick={onRetry} className={buttonClassName}>
            Try again
          </button>
        </>
      )}
      {!hasFailed && (
        <ProgressNotice
          title="Making a playback copy…"
          step={null}
          label="Playback copy progress"
          fraction={status?.progress ?? 0}
          note={`This browser can’t play ${describeVideoCodec(video)} video.`}
          onCancel={onCancel}
        />
      )}
    </NoticePanel>
  );
};

export default PlaybackCopyMessage;
