"use client";

import type { DragEvent, FC } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import DetectionToggle from "@/components/detection/DetectionToggle";
import MediaWorkspace from "@/components/editor/MediaWorkspace";
import DropZone from "@/components/media/DropZone";
import useMediaUpload from "@/components/media/useMediaUpload";
import ShortcutEditor from "@/components/shortcuts/ShortcutEditor";
import OpenShortcutsContext from "@/components/shortcuts/OpenShortcutsContext";
import useShortcutEditor from "@/components/shortcuts/useShortcutEditor";
import AppHeader from "./AppHeader";
import useDetectionDrawer from "./useDetectionDrawer";
import WorkspaceLayout from "./WorkspaceLayout";

const AppShell: FC = () => {
  const { uploadState, upload, close } = useMediaUpload();
  const media = uploadState.status === "ready" ? uploadState.media : null;
  const drawer = useDetectionDrawer();
  const shortcutEditor = useShortcutEditor();
  const detectionToggle = (
    <DetectionToggle isOpen={drawer.isOpen} onToggle={drawer.toggle} />
  );

  // With a file open, a file dropped anywhere replaces it. The drop zone
  // handles drops itself when nothing is open.
  const handleDrop = (event: DragEvent) => {
    const file = event.dataTransfer.files[0];
    if (!media || !file) return;
    event.preventDefault();
    upload(file).catch(() => undefined);
  };

  return (
    <OpenShortcutsContext value={shortcutEditor.open}>
      <Tooltip.Provider delayDuration={400}>
        <div
          className="flex h-dvh flex-col overflow-hidden"
          onDragOver={(event) => media && event.preventDefault()}
          onDrop={handleDrop}
        >
          {media && (
            <MediaWorkspace
              key={media.id}
              media={media}
              onOpenFile={(file) => upload(file).catch(() => undefined)}
              onCloseFile={close}
              drawer={drawer}
            />
          )}
          {!media && (
            <>
              <AppHeader
                fileName={null}
                fileActions={null}
                actions={detectionToggle}
                history={null}
                exportMenu={null}
              />
              <WorkspaceLayout
                video={
                  <DropZone
                    state={uploadState}
                    onFile={upload}
                    onCancel={close}
                  />
                }
                detection="Detection settings appear once a file is open."
                detectionChoice={drawer.choice}
                timeline="The timeline appears here."
              />
            </>
          )}
        </div>
        <ShortcutEditor
          open={shortcutEditor.isOpen}
          onOpenChange={shortcutEditor.setIsOpen}
        />
      </Tooltip.Provider>
    </OpenShortcutsContext>
  );
};

export default AppShell;
