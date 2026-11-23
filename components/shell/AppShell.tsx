"use client";

import type { FC } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import MediaWorkspace from "@/components/editor/MediaWorkspace";
import DropZone from "@/components/media/DropZone";
import useMediaUpload from "@/components/media/useMediaUpload";
import AppHeader from "./AppHeader";
import WorkspaceLayout from "./WorkspaceLayout";

const AppShell: FC = () => {
  const { uploadState, upload } = useMediaUpload();
  const media = uploadState.status === "ready" ? uploadState.media : null;

  return (
    <Tooltip.Provider delayDuration={400}>
      <div className="flex min-h-dvh flex-col">
        {media && <MediaWorkspace key={media.id} media={media} />}
        {!media && (
          <>
            <AppHeader fileName={null} actions={null} />
            <WorkspaceLayout
              video={<DropZone state={uploadState} onFile={upload} />}
              detection="Detection settings appear once a file is open."
              timeline="The timeline appears here."
            />
          </>
        )}
      </div>
    </Tooltip.Provider>
  );
};

export default AppShell;
