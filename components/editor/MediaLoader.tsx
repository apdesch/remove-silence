import type { FC } from "react";
import type { FileLoad } from "@/components/media/useMediaUpload";
import type { DetectionDrawer } from "@/components/shell/useDetectionDrawer";

import MediaPlaybackContext from "@/components/player/MediaPlaybackContext";
import useMediaPlayback from "@/components/player/useMediaPlayback";
import EmptyWorkspace from "@/components/shell/EmptyWorkspace";
import NoticePanel from "@/components/ui/NoticePanel";
import ProgressNotice from "@/components/ui/ProgressNotice";

import describeLoading from "./describeLoading";
import MediaWorkspace from "./MediaWorkspace";

type MediaLoaderProps = {
  load: FileLoad;
  onOpenFile: (file: File) => void;
  onCloseFile: () => void;
  drawer: DetectionDrawer;
};

// One notice for every step, from the upload until the workspace opens all
// at once. A notice per step would swap the Cancel button under a press,
// and the browser drops a click whose press began on another element.
const MediaLoader: FC<MediaLoaderProps> = ({ load, ...rest }) => {
  const media = load.status === "ready" ? load.media : null;
  const playback = useMediaPlayback(media, load.isStepped);
  const isOpen = playback.loading === null;
  return (
    <MediaPlaybackContext value={playback}>
      {media && isOpen && <MediaWorkspace media={media} {...rest} />}
      {!isOpen && (
        <EmptyWorkspace>
          <NoticePanel>
            <ProgressNotice
              {...describeLoading(load, playback)}
              onCancel={rest.onCloseFile}
            />
          </NoticePanel>
        </EmptyWorkspace>
      )}
    </MediaPlaybackContext>
  );
};

export default MediaLoader;
