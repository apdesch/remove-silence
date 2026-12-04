import type { FC } from "react";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { DetectionDrawer } from "@/components/shell/useDetectionDrawer";

import MediaPlaybackContext from "@/components/player/MediaPlaybackContext";
import PlaybackCopyMessage from "@/components/player/PlaybackCopyMessage";
import useMediaPlayback from "@/components/player/useMediaPlayback";
import EmptyWorkspace from "@/components/shell/EmptyWorkspace";

import MediaWorkspace from "./MediaWorkspace";

type MediaLoaderProps = {
  media: UploadedMedia;
  isStepped: boolean;
  onOpenFile: (file: File) => void;
  onCloseFile: () => void;
  drawer: DetectionDrawer;
};

// While the playback copy is made the upload's screen stays, with the
// same notice in the same place; the workspace opens all at once after.
const MediaLoader: FC<MediaLoaderProps> = ({ media, isStepped, ...rest }) => {
  const playback = useMediaPlayback(media, isStepped);
  const { video } = media.info;
  const copyNotice = video && (
    <div className="relative size-full">
      <PlaybackCopyMessage
        video={video}
        status={playback.copy.status}
        onCancel={playback.copy.cancel}
        onRetry={playback.copy.retry}
      />
    </div>
  );
  return (
    <MediaPlaybackContext value={playback}>
      {playback.isLoading && (
        <EmptyWorkspace viewer={copyNotice} drawer={rest.drawer} />
      )}
      {!playback.isLoading && <MediaWorkspace media={media} {...rest} />}
    </MediaPlaybackContext>
  );
};

export default MediaLoader;
