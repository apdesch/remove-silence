"use client";

import {  useContext, useState } from "react";

import type { FC, RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import type { Sequence } from "@/lib/timeline/buildSequence";
import type { Analysis } from "@/components/analysis/useAnalysis";
import type { Players } from "./standby/useTwoPlayers";
import type { MediaPlayback } from "./useMediaPlayback";
import type { Playback } from "./usePlayback";

import describeCopyReason from "@/lib/media/playback/describeCopyReason";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";

import AudioWaveform from "./AudioWaveform";
import MediaPlaybackContext from "./MediaPlaybackContext";
import PlaybackCopyMessage from "./PlaybackCopyMessage";
import ReverseCanvas from "./ReverseCanvas";
import Transport from "./Transport";
import useCopySource from "./useCopySource";
import useLatch from "./useLatch";
import useLoadOnFirstGesture from "./useLoadOnFirstGesture";
import usePosterUntilSeek from "./usePosterUntilSeek";

type VideoStageProps = {
  media: UploadedMedia;
  analysis: Analysis;
  players: Players;
  playback: Playback;
  sequence: Sequence;
  silences: readonly FrameRange[];
  reverseCanvasRef: RefObject<HTMLCanvasElement | null>;
};

const playbackErrorMessage =
  "This browser can’t play this file. Detection and export still work.";

const stageClassName = "relative min-h-0 flex-1 overflow-hidden rounded-md max-lg:aspect-video";
const standbyClassName = "absolute inset-0 size-full object-contain opacity-0";
const overlayClassName = "absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground";

const noPlayback: MediaPlayback = {
  isUnplayable: false,
  markUnplayable: () => undefined,
  copy: { status: null, cancel: () => undefined, retry: () => undefined },
  isCopyReady: false,
  audioProgress: 0,
  loading: null,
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
  players,
  playback,
  sequence,
  silences,
  reverseCanvasRef,
}) => {
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const timebase = getPlaybackTimebase(media.info);
  const { mediaRef, firstRef, secondRef } = players;
  const isSecond = mediaRef === secondRef;
  const { isPlaying, togglePlay, seekTo } = playback;
  const video = media.info.video;
  const isAudioOnly = video === null;
  const { isUnplayable, markUnplayable, copy, isCopyReady } = useContext(
    MediaPlaybackContext,
  ) ?? noPlayback;
  // A copy the browser needs takes over at once. One made in the
  // background loads into the hidden player straight away, which then takes
  // over at the next skip; the one on screen switches once it's hidden or
  // paused, so playing never stops for it.
  const isFirstOnCopy = useLatch(
    isCopyReady && (isUnplayable || !isPlaying || isSecond),
  );
  const isSecondOnCopy = useLatch(
    isCopyReady && (isUnplayable || !isPlaying || !isSecond),
  );
  const copyUrl = `/api/media/${media.id}/playback-copy`;
  useCopySource(firstRef, isFirstOnCopy ? copyUrl : null);
  useCopySource(secondRef, isSecondOnCopy ? copyUrl : null);
  useLoadOnFirstGesture(firstRef);
  useLoadOnFirstGesture(secondRef);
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
  const poster = usePosterUntilSeek({
    mediaId: media.id,
    isVideo: !isAudioOnly,
    firstRef,
    secondRef,
  });
  const playbackSource = isAudioOnly
    ? `/api/media/${media.id}/audio`
    : `/api/media/${media.id}`;

  return (
    <div className="flex size-full flex-col gap-2">
      <div className={`${stageClassName} ${stageColor}`} data-stage-picture>
        <video
          ref={firstRef}
          src={playbackSource}
          preload="metadata"
          poster={poster}
          playsInline
          onError={handleError}
          onLoadedMetadata={(event) => handleMetadata(event.currentTarget)}
          aria-hidden={isSecond}
          className="size-full object-contain"
        />
        {!isAudioOnly && (
          <video
            ref={secondRef}
            src={playbackSource}
            preload="auto"
            poster={poster}
            playsInline
            onError={isSecond ? handleError : undefined}
            aria-hidden={!isSecond}
            className={standbyClassName}
          />
        )}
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
        {isAwaitingCopy && (
          <PlaybackCopyMessage
            reason={describeCopyReason(media)}
            status={copy.status}
            onCancel={copy.cancel}
            onRetry={copy.retry}
          />
        )}
        {hasPlaybackError && (
          <p className={overlayClassName}>{playbackErrorMessage}</p>
        )}
      </div>
      <Transport
        mediaRef={mediaRef}
        timebase={timebase}
        sequence={sequence}
        silences={silences}
        onSeek={seekTo}
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
      />
    </div>
  );
};

export default VideoStage;
