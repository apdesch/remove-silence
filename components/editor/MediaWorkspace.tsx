"use client";

import { useRef, useState, type FC } from "react";
import useAnalysis from "@/components/analysis/useAnalysis";
import DetectionPanel from "@/components/detection/DetectionPanel";
import DetectionToggle from "@/components/detection/DetectionToggle";
import FileActions from "@/components/media/FileActions";
import usePlayback from "@/components/player/usePlayback";
import usePlaybackJumps from "@/components/player/usePlaybackJumps";
import VideoStage from "@/components/player/VideoStage";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import AppHeader from "@/components/shell/AppHeader";
import type { DetectionDrawer } from "@/components/shell/useDetectionDrawer";
import WorkspaceLayout from "@/components/shell/WorkspaceLayout";
import Timeline from "@/components/timeline/Timeline";
import describeChannels from "@/lib/media/describeChannels";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";
import buildSequence, {
  type SequenceMode,
} from "@/lib/timeline/buildSequence";
import describeRemoval from "@/lib/timeline/describeRemoval";
import findPlayedRanges from "@/lib/timeline/findPlayedRanges";
import ConfirmDiscardDialog from "./ConfirmDiscardDialog";
import useDetectionRuns from "./useDetectionRuns";
import useEditorHistory from "./useEditorHistory";
import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

type MediaWorkspaceProps = {
  media: UploadedMedia;
  onOpenFile: (file: File) => void;
  onCloseFile: () => void;
  drawer: DetectionDrawer;
};
type PendingDiscard = { kind: "close" } | { kind: "open"; file: File } | null;

// Everything for one open file: its analysis worker, the editing history
// (regions and settings, with undo) and playback.
const MediaWorkspace: FC<MediaWorkspaceProps> = ({
  media,
  onOpenFile,
  onCloseFile,
  drawer,
}) => {
  const { channels } = media.info.audio;
  const laneChannels = channels === 2 ? 2 : 1;
  const { analysis, ranges, detect } = useAnalysis(media.id, laneChannels);
  const timebase = getPlaybackTimebase(media.info);
  const { rate } = timebase;
  const framesPerSecond = toFramesPerSecond(rate);
  const totalFrames = Math.round(
    (media.info.durationSeconds * rate.numerator) / rate.denominator,
  );
  const editor = useEditorHistory(totalFrames);
  const mediaRef = useRef<HTMLVideoElement>(null);
  const playback = usePlayback(mediaRef, rate);
  const [pendingDiscard, setPendingDiscard] = useState<PendingDiscard>(null);
  const [sequenceMode, setSequenceMode] = useState<SequenceMode>("ripple");

  useDetectionRuns({
    isReady: analysis.status === "ready",
    needsDetection: editor.needsDetection,
    values: editor.values,
    media,
    ranges,
    detect,
    record: editor.recordDetection,
  });

  const { regions, cuts } = editor.document;
  const sequence = buildSequence(cuts, totalFrames, sequenceMode);
  // After a cut, playback plays only the clips: it jumps over what was
  // removed with ripple, and stays silent there with gaps. Before one,
  // Skip silences previews the edit by jumping over marked silences.
  const { settings } = usePlaybackSettings();
  const jumps = findPlayedRanges({
    cuts,
    sequenceMode,
    isSkipping: settings.skipSilences,
    regions,
    totalFrames,
  });
  const { isPlaying } = playback;
  usePlaybackJumps(mediaRef, isPlaying, jumps, rate, settings.loop);
  // The silences on screen: none until the first detection is back.
  const silences = ranges === null ? null : regions;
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
      silences={silences}
      totalFrames={totalFrames}
      keptCount={keptCount}
      removal={describeRemoval(silences, totalFrames, framesPerSecond)}
      isCut={sequence.isCut}
    />
  );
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
        actions={
          <DetectionToggle isOpen={drawer.isOpen} onToggle={drawer.toggle} />
        }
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
            sequence={sequence}
            silences={silences ?? []}
          />
        }
        detection={panel}
        detectionChoice={drawer.choice}
        timeline={
          <Timeline
            analysis={analysis}
            silences={silences}
            regions={regions}
            cuts={cuts}
            sequenceMode={sequenceMode}
            onSequenceModeChange={setSequenceMode}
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
