import type { FC, RefObject } from "react";
import { Music } from "lucide-react";
import useAnalysis from "@/components/analysis/useAnalysis";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import WaveformCanvas from "./WaveformCanvas";
import WaveformScrubber from "./WaveformScrubber";

type AudioWaveformProps = {
  mediaId: string;
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  durationSeconds: number;
  timebase: PlaybackTimebase;
  onSeek: (seconds: number) => void;
};

const noticeClassName = "absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground";
const upcomingCanvasClassName = "absolute inset-0 size-full text-wave-unplayed";
const playedCanvasClassName = "absolute inset-0 size-full text-primary";

const AudioWaveform: FC<AudioWaveformProps> = ({
  mediaId,
  mediaRef,
  isPlaying,
  durationSeconds,
  timebase,
  onSeek,
}) => {
  const analysis = useAnalysis(mediaId);

  const isLoading = analysis.status === "loading";
  if (isLoading) return <p className={noticeClassName}>Reading audio…</p>;
  if (analysis.status === "failed") {
    return (
      <div className={noticeClassName}>
        <Music className="size-8" aria-hidden />
        <p>Audio only</p>
      </div>
    );
  }
  return (
    <WaveformScrubber
      mediaRef={mediaRef}
      isPlaying={isPlaying}
      durationSeconds={durationSeconds}
      timebase={timebase}
      onSeek={onSeek}
      upcomingLayer={
        <WaveformCanvas
          peaks={analysis.peaks}
          className={upcomingCanvasClassName}
        />
      }
      playedLayer={
        <WaveformCanvas
          peaks={analysis.peaks}
          className={playedCanvasClassName}
        />
      }
    />
  );
};

export default AudioWaveform;
