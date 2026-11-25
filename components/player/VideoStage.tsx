"use client";

import { useState, type FC, type RefObject } from "react";
import type { Analysis } from "@/components/analysis/useAnalysis";
import type { UploadedMedia } from "@/lib/media/uploadMedia";
import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";
import AudioWaveform from "./AudioWaveform";
import ReverseCanvas from "./ReverseCanvas";
import Transport from "./Transport";
import type { Playback } from "./usePlayback";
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
  const isAudioOnly = media.info.video === null;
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
          onError={() => setHasPlaybackError(true)}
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
