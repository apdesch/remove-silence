"use client";

import type { FC } from "react";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { DetectionDrawer } from "@/components/shell/useDetectionDrawer";

import toNleTimeline from "@/lib/export/nle/toNleTimeline";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";
import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";
import buildExportSequence from "@/lib/timeline/buildExportSequence";
import describeRemoval from "@/lib/timeline/describeRemoval";
import findEdges from "@/lib/timeline/findEdges";
import findExportBlock from "@/lib/timeline/findExportBlock";

import useAnalysis from "@/components/analysis/useAnalysis";
import DetectionPanel from "@/components/detection/DetectionPanel";
import DetectionToggle from "@/components/detection/DetectionToggle";
import ExportMenu from "@/components/export/ExportMenu";
import FileActions from "@/components/media/FileActions";
import VolumeMeter from "@/components/meter/VolumeMeter";
import MuteContext from "@/components/player/MuteContext";
import useTwoPlayers from "@/components/player/standby/useTwoPlayers";
import ScrubAudioContext from "@/components/player/tape/ScrubAudioContext";
import TapeClockContext from "@/components/player/tape/TapeClockContext";
import usePlayback from "@/components/player/usePlayback";
import VideoStage from "@/components/player/VideoStage";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import AppHeader from "@/components/shell/AppHeader";
import WorkspaceLayout from "@/components/shell/WorkspaceLayout";
import Timeline from "@/components/timeline/Timeline";

import ConfirmDiscardDialog from "./ConfirmDiscardDialog";
import useDetectionRuns from "./useDetectionRuns";
import useDiscardGuard from "./useDiscardGuard";
import useEditorHistory from "./useEditorHistory";
import useSequencePlayback from "./useSequencePlayback";
import useWorkspacePlayback from "./useWorkspacePlayback";
import useWorkspaceShortcuts from "./useWorkspaceShortcuts";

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
  const { audio } = media.info;
  const laneChannels = audio.channels === 2 ? 2 : 1;
  const { analysis, ranges, detect } = useAnalysis(media.id, laneChannels);
  const timebase = getPlaybackTimebase(media.info);
  const { rate } = timebase;
  const framesPerSecond = toFramesPerSecond(rate);
  const totalFrames = Math.round(
    (media.info.durationSeconds * rate.numerator) / rate.denominator,
  );
  const editor = useEditorHistory(totalFrames);
  const players = useTwoPlayers();
  const { mediaRef } = players;
  const playback = usePlayback(mediaRef, rate);
  const { settings } = usePlaybackSettings();

  useDetectionRuns({
    isReady: analysis.status === "ready",
    needsDetection: editor.needsDetection,
    values: editor.values,
    media,
    ranges,
    detect,
    record: editor.recordDetection,
  });

  const { regions, cuts, splits } = editor.document;
  const {
    sequence,
    sequenceMode,
    setSequenceMode,
    jumps,
  } = useSequencePlayback({
    players,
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
  const {
    isMuted,
    toggleMute,
    reversePlayback,
    steeredPlayback,
    scrubAudio,
  } = useWorkspacePlayback({
    mediaRef,
    media,
    rate,
    playback,
    jumps,
  });
  useWorkspaceShortcuts({
    mediaRef,
    playback: steeredPlayback,
    reversePlayback,
    rate,
    totalFrames,
    edges: findEdges(sequence, regions, splits),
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
  const meter = analysis.status === "ready" && settings.volumeMeter && (
    <VolumeMeter
      lanes={analysis.lanePeaks}
      mediaRef={mediaRef}
      isPlaying={playback.isPlaying}
      rate={rate}
      totalFrames={totalFrames}
      thresholdDb={editor.values.thresholdDb}
    />
  );
  return (
    <TapeClockContext value={reversePlayback.clock}>
      <ScrubAudioContext value={scrubAudio}>
        <MuteContext value={{ isMuted, toggleMute }}>
          <AppHeader
            fileName={media.fileName}
            fileActions={
              <FileActions
                onOpenFile={discard.requestOpen}
                onCloseFile={discard.requestClose}
              />
            }
            actions={
              <DetectionToggle
                isOpen={drawer.isOpen}
                onToggle={drawer.toggle}
              />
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
                readTimeline={(editorRate, fades) => {
                  const sourceFrames = totalFrames;
                  const options = { sourceFrames, editorRate, fades };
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
                players={players}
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
                mediaId={media.id}
                analysis={analysis}
                silences={silences}
                regions={regions}
                cuts={cuts}
                splits={splits}
                sequenceMode={sequenceMode}
                onSequenceModeChange={setSequenceMode}
                timebase={timebase}
                totalFrames={totalFrames}
                mediaRef={mediaRef}
                isPlaying={playback.isPlaying}
                audio={audio}
                onSeek={steeredPlayback.seekTo}
                onEdit={editor.edit}
                meter={meter}
              />
            }
          />
          <ConfirmDiscardDialog {...discard.dialog} />
        </MuteContext>
      </ScrubAudioContext>
    </TapeClockContext>
  );
};

export default MediaWorkspace;
