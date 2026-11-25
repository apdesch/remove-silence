"use client";

import { useState, type FC, type RefObject } from "react";
import type { Analysis } from "@/components/analysis/useAnalysis";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";
import AudioWaveform from "./AudioWaveform";
import ReverseCanvas from "./ReverseCanvas";
import Transport from "./Transport";
import PlaybackCopyMessage from "./PlaybackCopyMessage";
import useCopySource from "./useCopySource";
import type { Playback } from "./usePlayback";
import usePlayability from "./usePlayability";
import usePlaybackCopy from "./usePlaybackCopy";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Sequence } from "@/lib/timeline/buildSequence";

type VideoStageProps = {
  media: UploadedMedia;
  analysis: Analysis;
  mediaRef: RefObject<HTMLVideoElement | null>;
  playback: Playback;
  sequence: Sequence;
  silences: readonly FrameRange[];
  reverseCanvasRef: RefObject<HTMLCanvasElement | null>;
};

const playbackErrorMessage =
  "This browser can’t play this file. Detection and export still work.";
const stageClassName = "relative min-h-0 flex-1 overflow-hidden rounded-md max-lg:aspect-video";
const overlayClassName = "absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground";

const VideoStage: FC<VideoStageProps> = ({
  media,
  analysis,
  mediaRef,
  playback,
  sequence,
  silences,
  reverseCanvasRef,
}) => {
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const timebase = getPlaybackTimebase(media.info);
  const { isPlaying, togglePlay, stepFrames, seekTo } = playback;
  const video = media.info.video;
  const isAudioOnly = video === null;
  const { playability, markUnplayable } = usePlayability(video);
  const isUnplayable = video !== null && playability === "unplayable";
  const copy = usePlaybackCopy(media.id, isUnplayable);
  const isCopyReady = copy.status?.state === "done";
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
  const stageColor = isAudioOnly ? "bg-muted" : "bg-black";
  const playbackSource = isAudioOnly
    ? `/api/media/${media.id}/audio`
    : `/api/media/${media.id}`;

  return (
    <div className="flex size-full flex-col gap-2">
      <div className={`${stageClassName} ${stageColor}`}>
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
        {isUnplayable && !isCopyReady && (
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
      </div>
      <Transport
        mediaRef={mediaRef}
        timebase={timebase}
        sequence={sequence}
        silences={silences}
        onSeek={seekTo}
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onStepFrames={stepFrames}
      />
    </div>
  );
};

export default VideoStage;
