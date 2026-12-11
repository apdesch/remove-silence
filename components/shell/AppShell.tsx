"use client";

import * as Tooltip from "@radix-ui/react-tooltip";
import dynamic from "next/dynamic";
import { useEffect } from "react";

import type { FC } from "react";

import TouchDebug from "@/components/dev/TouchDebug";
import DropZone from "@/components/media/DropZone";
import useMediaUpload from "@/components/media/useMediaUpload";
import useAudioUnlock from "@/components/player/tape/useAudioUnlock";
import OpenShortcutsContext from "@/components/shortcuts/OpenShortcutsContext";
import ShortcutEditor from "@/components/shortcuts/ShortcutEditor";
import useShortcutEditor from "@/components/shortcuts/useShortcutEditor";

import EmptyWorkspace from "./EmptyWorkspace";
import FfmpegNotice from "./FfmpegNotice";
import useDetectionDrawer from "./useDetectionDrawer";
import useFfmpegMissing from "./useFfmpegMissing";
import useFileDrop from "./useFileDrop";

// The editor is most of the app's code and isn't needed until a file is
// chosen, so the upload panel works first and the editor loads right after,
// before anyone can pick a file. (Safari has no requestIdleCallback.)
const loadEditor = () => import("@/components/editor/MediaLoader");
const MediaLoader = dynamic(loadEditor);

// Set by pnpm dev:lan --touch-debug; Next writes it into the page.
const isTouchDebug = process.env.NEXT_PUBLIC_TOUCH_DEBUG === "1";

const AppShell: FC = () => {
  const { uploadState, upload, close } = useMediaUpload();
  useAudioUnlock();
  const isLoaded = uploadState.status === "ready";
  const load = isLoaded || uploadState.status === "uploading"
    ? uploadState
    : null;
  const drawer = useDetectionDrawer();
  const shortcutEditor = useShortcutEditor();
  const isFfmpegMissing = useFfmpegMissing();
  useEffect(() => {
    void loadEditor();
  }, []);

  const openFile = (file: File) => {
    upload(file).catch(() => undefined);
  };
  // A file dropped anywhere opens, or replaces the open one.
  const drop = useFileDrop(openFile, uploadState.status !== "uploading");

  if (isFfmpegMissing) return <FfmpegNotice />;

  return (
    <OpenShortcutsContext value={shortcutEditor.open}>
      <Tooltip.Provider delayDuration={400}>
        <div
          className="flex h-dvh flex-col overflow-hidden"
          onDragOver={drop.onDragOver}
          onDragLeave={drop.onDragLeave}
          onDrop={drop.onDrop}
        >
          {load && (
            <MediaLoader
              key={load.loadId}
              load={load}
              onOpenFile={openFile}
              onCloseFile={close}
              drawer={drawer}
            />
          )}
          {!load && (
            <EmptyWorkspace>
              <DropZone
                state={uploadState}
                isDragging={drop.isDragging}
                onFile={upload}
                onDismiss={close}
              />
            </EmptyWorkspace>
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
