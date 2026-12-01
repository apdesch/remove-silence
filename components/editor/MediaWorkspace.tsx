"use client";

import { useRef, useState, type FC } from "react";
import useAnalysis from "@/components/analysis/useAnalysis";
import DetectionPanel from "@/components/detection/DetectionPanel";
import DetectionToggle from "@/components/detection/DetectionToggle";
import ExportMenu from "@/components/export/ExportMenu";
import toNleTimeline from "@/lib/export/nle/toNleTimeline";
import buildExportSequence from "@/lib/timeline/buildExportSequence";
import findExportBlock from "@/lib/timeline/findExportBlock";
import FileActions from "@/components/media/FileActions";
import usePlayback from "@/components/player/usePlayback";
import VideoStage from "@/components/player/VideoStage";
import AppHeader from "@/components/shell/AppHeader";
import type { DetectionDrawer } from "@/components/shell/useDetectionDrawer";
import WorkspaceLayout from "@/components/shell/WorkspaceLayout";
import Timeline from "@/components/timeline/Timeline";
import TrackLabel from "@/components/timeline/TrackLabel";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";
import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";
import describeRemoval from "@/lib/timeline/describeRemoval";
import ConfirmDiscardDialog from "./ConfirmDiscardDialog";
import useDetectionRuns from "./useDetectionRuns";
import useDiscardGuard from "./useDiscardGuard";
import useEditorHistory from "./useEditorHistory";
import useSequencePlayback from "./useSequencePlayback";
import useWorkspaceShortcuts from "./useWorkspaceShortcuts";
import ScrubAudioContext from "@/components/player/tape/ScrubAudioContext";
import TapeClockContext from "@/components/player/tape/TapeClockContext";
import useScrubAudio from "@/components/player/tape/useScrubAudio";
import withTapeStops from "@/components/player/tape/withTapeStops";
import useReversePlayback from "@/components/player/tape/useReversePlayback";
import usePlaybackSpeed from "@/components/player/usePlaybackSpeed";
import usePlaybackVolume from "@/components/player/usePlaybackVolume";

type MediaWorkspaceProps = {
  media: UploadedMedia;
  onOpenFile: (file: File) => void;
  onCloseFile: () => void;
  drawer: DetectionDrawer;
};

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
  const {
    sequence,
    sequenceMode,
    setSequenceMode,
    jumps,
  } = useSequencePlayback({
    mediaRef,
    isPlaying: playback.isPlaying,
    regions,
    cuts,
    totalFrames,
    rate,
  });
  const discard = useDiscardGuard({
    fileName: media.fileName,
    hasEdits: editor.canUndo,
    onOpenFile,
    onCloseFile,
  });
  const silences = ranges === null ? null : regions;
  const keptCount = regions.filter((region) => region.state === "keep").length;
  usePlaybackSpeed(mediaRef);
  const [isMuted, setIsMuted] = useState(false);
  const toggleMute = () => setIsMuted((wasMuted) => !wasMuted);
  usePlaybackVolume(mediaRef, isMuted);
  const reversePlayback = useReversePlayback({
    mediaRef,
    mediaId: media.id,
    rate,
    hasVideo: media.info.video !== null,
    jumps,
    isMuted,
  });
  const steeredPlayback = withTapeStops(playback, reversePlayback.stopReverse);
  const scrubAudio = useScrubAudio({
    mediaRef,
    mediaId: media.id,
    stopReverse: reversePlayback.stopReverse,
    isMuted,
  });
  useWorkspaceShortcuts({
    mediaRef,
    playback: steeredPlayback,
    reversePlayback,
    rate,
    totalFrames,
    silences: silences ?? [],
    isCut: sequence.isCut,
    onUndo: editor.undo,
    onRedo: editor.redo,
    onRippleDelete: () => editor.edit({ type: "rippleDelete" }),
    onToggleMute: toggleMute,
  });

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
  // The kept source ranges, in order; the sequence's mode says whether the
  // export closes the gaps or mutes them.
  const exportSequence = buildExportSequence(editor.document, sequenceMode);
  const keptRanges = exportSequence.clips.map((clip) => {
    return { start: clip.sourceStart, end: clip.sourceEnd };
  });
  return (
    <TapeClockContext value={reversePlayback.clock}>
      <ScrubAudioContext value={scrubAudio}>
        <AppHeader
          fileName={media.fileName}
          fileActions={
            <FileActions
              onOpenFile={discard.requestOpen}
              onCloseFile={discard.requestClose}
            />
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
          exportMenu={
            <ExportMenu
              mediaId={media.id}
              hasVideo={media.info.video !== null}
              mode={exportSequence.mode}
              kept={keptRanges}
              block={findExportBlock(editor.document)}
              readTimeline={(editorRate) => {
                const options = { sourceFrames: totalFrames, editorRate };
                return toNleTimeline(media, exportSequence, options);
              }}
            />
          }
        />
        <WorkspaceLayout
          video={
            <VideoStage
              media={media}
              analysis={analysis}
              mediaRef={mediaRef}
              playback={steeredPlayback}
              sequence={sequence}
              silences={silences ?? []}
              reverseCanvasRef={reversePlayback.canvasRef}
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
                <TrackLabel
                  channels={channels}
                  isMuted={isMuted}
                  onToggleMute={toggleMute}
                />
              }
              onSeek={steeredPlayback.seekTo}
              onEdit={editor.edit}
            />
          }
        />
        <ConfirmDiscardDialog {...discard.dialog} />
      </ScrubAudioContext>
    </TapeClockContext>
  );
};

export default MediaWorkspace;
