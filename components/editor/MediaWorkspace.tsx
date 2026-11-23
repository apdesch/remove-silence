"use client";

import { useRef, useState, type FC } from "react";
import useAnalysis from "@/components/analysis/useAnalysis";
import DetectionBottomSheet from "@/components/detection/DetectionBottomSheet";
import DetectionPanel from "@/components/detection/DetectionPanel";
import DetectionSideSheet from "@/components/detection/DetectionSideSheet";
import FileActions from "@/components/media/FileActions";
import usePlayback from "@/components/player/usePlayback";
import VideoStage from "@/components/player/VideoStage";
import AppHeader from "@/components/shell/AppHeader";
import useScreenSize from "@/components/shell/useScreenSize";
import WorkspaceLayout from "@/components/shell/WorkspaceLayout";
import Timeline from "@/components/timeline/Timeline";
import describeDetectionResult from "@/lib/detect/describeDetectionResult";
import describeChannels from "@/lib/media/describeChannels";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";
import ConfirmDiscardDialog from "./ConfirmDiscardDialog";
import useDetectionRuns from "./useDetectionRuns";
import useEditorHistory from "./useEditorHistory";

type MediaWorkspaceProps = {
  media: UploadedMedia;
  onOpenFile: (file: File) => void;
  onCloseFile: () => void;
};
type PendingDiscard = { kind: "close" } | { kind: "open"; file: File } | null;

// Everything for one open file: its analysis worker, the editing history
// (regions and settings, with undo), playback, and where the Detection
// panel lives for this screen size.
const MediaWorkspace: FC<MediaWorkspaceProps> = ({
  media,
  onOpenFile,
  onCloseFile,
}) => {
  const { channels } = media.info.audio;
  const laneChannels = channels === 2 ? 2 : 1;
  const { analysis, ranges, detect } = useAnalysis(media.id, laneChannels);
  const screenSize = useScreenSize();
  const timebase = getPlaybackTimebase(media.info);
  const { rate } = timebase;
  const totalFrames = Math.round(
    (media.info.durationSeconds * rate.numerator) / rate.denominator,
  );
  const editor = useEditorHistory(totalFrames);
  const mediaRef = useRef<HTMLVideoElement>(null);
  const playback = usePlayback(mediaRef, rate);
  const [pendingDiscard, setPendingDiscard] = useState<PendingDiscard>(null);

  useDetectionRuns({
    isReady: analysis.status === "ready",
    needsDetection: editor.needsDetection,
    values: editor.values,
    media,
    ranges,
    detect,
    record: editor.recordDetection,
  });

  const { regions } = editor.document;
  const shownRanges = ranges === null ? null : regions;
  const keptCount = regions.filter((region) => region.state === "keep").length;

  // Closing or replacing the file asks first when there's anything to lose.
  const requestClose = () => {
    if (!editor.canUndo) return onCloseFile();
    setPendingDiscard({ kind: "close" });
  };
  const requestOpen = (file: File) => {
    if (!editor.canUndo) return onOpenFile(file);
    setPendingDiscard({ kind: "open", file });
  };
  const confirmDiscard = () => {
    if (pendingDiscard?.kind === "close") onCloseFile();
    if (pendingDiscard?.kind === "open") onOpenFile(pendingDiscard.file);
    setPendingDiscard(null);
  };

  const panel = (
    <DetectionPanel
      values={editor.values}
      onChange={editor.changeValues}
      ranges={shownRanges}
      totalFrames={totalFrames}
      keptCount={keptCount}
      showHeading={screenSize === "desktop"}
    />
  );
  const summary = describeDetectionResult(shownRanges, totalFrames);
  const sideSheet = <DetectionSideSheet>{panel}</DetectionSideSheet>;
  const discardTitle = pendingDiscard?.kind === "open"
    ? `Open another file instead of ${media.fileName}?`
    : `Close ${media.fileName}?`;
  const discardLabel =
    pendingDiscard?.kind === "open" ? "Open file" : "Close file";

  return (
    <>
      <AppHeader
        fileName={media.fileName}
        fileActions={
          <FileActions onOpenFile={requestOpen} onCloseFile={requestClose} />
        }
        actions={screenSize === "tablet" && sideSheet}
        history={{
          canUndo: editor.canUndo,
          canRedo: editor.canRedo,
          onUndo: editor.undo,
          onRedo: editor.redo,
        }}
      />
      <WorkspaceLayout
        video={
          <VideoStage
            media={media}
            analysis={analysis}
            mediaRef={mediaRef}
            playback={playback}
          />
        }
        detection={screenSize === "desktop" ? panel : null}
        timeline={
          <Timeline
            analysis={analysis}
            ranges={shownRanges}
            regions={regions}
            timebase={timebase}
            totalFrames={totalFrames}
            mediaRef={mediaRef}
            isPlaying={playback.isPlaying}
            trackLabel={
              <span className="flex items-center gap-2">
                <span className="text-sm text-foreground">Track 1</span>
                <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                  {describeChannels(channels)}
                </span>
              </span>
            }
            onSeek={playback.seekTo}
            onEdit={editor.edit}
          />
        }
      />
      {screenSize === "phone" && (
        <DetectionBottomSheet summary={summary}>{panel}</DetectionBottomSheet>
      )}
      <ConfirmDiscardDialog
        title={pendingDiscard ? discardTitle : null}
        confirmLabel={discardLabel}
        onConfirm={confirmDiscard}
        onCancel={() => setPendingDiscard(null)}
      />
    </>
  );
};

export default MediaWorkspace;
