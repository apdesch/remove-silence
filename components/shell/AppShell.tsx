"use client";

import * as Tooltip from "@radix-ui/react-tooltip";

import type { DragEvent, FC } from "react";

import TouchDebug from "@/components/dev/TouchDebug";
import MediaLoader from "@/components/editor/MediaLoader";
import DropZone from "@/components/media/DropZone";
import UploadStepsContext from "@/components/media/UploadStepsContext";
import useMediaUpload from "@/components/media/useMediaUpload";
import useAudioUnlock from "@/components/player/tape/useAudioUnlock";
import OpenShortcutsContext from "@/components/shortcuts/OpenShortcutsContext";
import ShortcutEditor from "@/components/shortcuts/ShortcutEditor";
import useShortcutEditor from "@/components/shortcuts/useShortcutEditor";

import EmptyWorkspace from "./EmptyWorkspace";
import FfmpegNotice from "./FfmpegNotice";
import useDetectionDrawer from "./useDetectionDrawer";
import useFfmpegMissing from "./useFfmpegMissing";

// Set by pnpm dev:lan --touch-debug; Next writes it into the page.
const isTouchDebug = process.env.NEXT_PUBLIC_TOUCH_DEBUG === "1";

const AppShell: FC = () => {
  const { uploadState, upload, close } = useMediaUpload();
  useAudioUnlock();
  const media = uploadState.status === "ready" ? uploadState.media : null;
  const isStepped = uploadState.status === "ready" && uploadState.isStepped;
  const drawer = useDetectionDrawer();
  const shortcutEditor = useShortcutEditor();
  const isFfmpegMissing = useFfmpegMissing();

  // With a file open, a file dropped anywhere replaces it. The drop zone
  // handles drops itself when nothing is open.
  const handleDrop = (event: DragEvent) => {
    const file = event.dataTransfer.files[0];
    if (!media || !file) return;
    event.preventDefault();
    upload(file).catch(() => undefined);
  };

  if (isFfmpegMissing) return <FfmpegNotice />;

  return (
    <OpenShortcutsContext value={shortcutEditor.open}>
      <Tooltip.Provider delayDuration={400}>
        <div
          className="flex h-dvh flex-col overflow-hidden"
          onDragOver={(event) => media && event.preventDefault()}
          onDrop={handleDrop}
        >
          {media && (
            <UploadStepsContext value={isStepped}>
              <MediaLoader
                key={media.id}
                media={media}
                isStepped={isStepped}
                onOpenFile={(file) => upload(file).catch(() => undefined)}
                onCloseFile={close}
                drawer={drawer}
              />
            </UploadStepsContext>
          )}
          {!media && (
            <EmptyWorkspace
              viewer={
                <DropZone
                  state={uploadState}
                  onFile={upload}
                  onCancel={close}
                />
              }
              drawer={drawer}
            />
          )}
        </div>
        <ShortcutEditor
          open={shortcutEditor.isOpen}
          onOpenChange={shortcutEditor.setIsOpen}
        />
        {isTouchDebug && <TouchDebug />}
      </Tooltip.Provider>
    </OpenShortcutsContext>
  );
};

export default AppShell;
