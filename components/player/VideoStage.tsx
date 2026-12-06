"use client";

import {  useContext, useState } from "react";

import type { FC, ReactNode, RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { Sequence } from "@/lib/timeline/buildSequence";
import type { Analysis } from "@/components/analysis/useAnalysis";
import type { MediaPlayback } from "./useMediaPlayback";
import type { Playback } from "./usePlayback";

import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";

import MeterDrawer from "@/components/meter/MeterDrawer";
import MeterToggle from "@/components/meter/MeterToggle";
import useScreenSize from "@/components/shell/useScreenSize";

import AudioWaveform from "./AudioWaveform";
import MediaPlaybackContext from "./MediaPlaybackContext";
import PlaybackCopyMessage from "./PlaybackCopyMessage";
import ReverseCanvas from "./ReverseCanvas";
import Transport from "./Transport";
import useCopySource from "./useCopySource";

type VideoStageProps = {
  media: UploadedMedia;
  analysis: Analysis;
  mediaRef: RefObject<HTMLVideoElement | null>;
  playback: Playback;
  sequence: Sequence;
  silences: readonly FrameRange[];
  reverseCanvasRef: RefObject<HTMLCanvasElement | null>;
  meter: ReactNode;
};

const playbackErrorMessage =
  "This browser can’t play this file. Detection and export still work.";
const stageClassName = "relative min-h-0 flex-1 overflow-hidden rounded-md max-lg:aspect-video";
const overlayClassName = "absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground";

const noPlayback: MediaPlayback = {
  isUnplayable: false,
  markUnplayable: () => undefined,
  copy: { status: null, cancel: () => undefined, retry: () => undefined },
  isCopyReady: false,
  isLoading: false,
};

// Black for a picture, muted for an audio file's waveform, and the panel's
// own color while the playback copy is made, as during the upload.
const pickStageColor = (isAudioOnly: boolean, isAwaitingCopy: boolean) => {
  if (isAudioOnly) return "bg-muted";
  return isAwaitingCopy ? "" : "bg-black";
};

const VideoStage: FC<VideoStageProps> = ({
  media,
  analysis,
  mediaRef,
  playback,
  sequence,
  silences,
  reverseCanvasRef,
  meter,
}) => {
  const isPhone = useScreenSize() === "phone";
  const [isMeterOpen, setIsMeterOpen] = useState(false);
  const phoneMeter = isPhone && meter;
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const timebase = getPlaybackTimebase(media.info);
  const { isPlaying, togglePlay, seekTo } = playback;
  const video = media.info.video;
  const isAudioOnly = video === null;
  const { isUnplayable, markUnplayable, copy, isCopyReady } = useContext(
    MediaPlaybackContext,
  ) ?? noPlayback;
  const copyUrl = `/api/media/${media.id}/playback-copy`;
  useCopySource(mediaRef, isCopyReady ? copyUrl : null);
  const handleError = () => {
    if (isAudioOnly) setHasPlaybackError(true);
    else markUnplayable();
  };
  // A file can load without error and still decode no picture (ProRes in
  // Chrome): its video size then stays 0.
  const handleMetadata = (element: HTMLVideoElement) => {
    if (!isAudioOnly && element.videoWidth === 0) markUnplayable();
  };
  const isAwaitingCopy = isUnplayable && !isCopyReady;
  const stageColor = pickStageColor(isAudioOnly, isAwaitingCopy);
  const playbackSource = isAudioOnly
    ? `/api/media/${media.id}/audio`
    : `/api/media/${media.id}`;

  return (
    <div className="flex size-full flex-col gap-2">
      <div className={`${stageClassName} ${stageColor}`} data-stage-picture>
        <video
          ref={mediaRef}
          src={playbackSource}
          preload="metadata"
          playsInline
          onError={handleError}
          onLoadedMetadata={(event) => handleMetadata(event.currentTarget)}
          className="size-full object-contain"
        />
        {!isAudioOnly && <ReverseCanvas canvasRef={reverseCanvasRef} />}
        {isAudioOnly && !hasPlaybackError && (
          <AudioWaveform
            analysis={analysis}
            mediaRef={mediaRef}
            isPlaying={isPlaying}
            durationSeconds={media.info.durationSeconds}
            timebase={timebase}
            onSeek={seekTo}
          />
        )}
        {video && isAwaitingCopy && (
          <PlaybackCopyMessage
            video={video}
            status={copy.status}
            onCancel={copy.cancel}
            onRetry={copy.retry}
          />
        )}
        {hasPlaybackError && (
          <p className={overlayClassName}>{playbackErrorMessage}</p>
        )}
        {phoneMeter && isMeterOpen && <MeterDrawer>{meter}</MeterDrawer>}
      </div>
      <Transport
        mediaRef={mediaRef}
        timebase={timebase}
        sequence={sequence}
        silences={silences}
        onSeek={seekTo}
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        meterToggle={phoneMeter && (
          <MeterToggle
            isOpen={isMeterOpen}
            onToggle={() => setIsMeterOpen((isOpen) => !isOpen)}
          />
        )}
      />
    </div>
  );
};

export default VideoStage;
