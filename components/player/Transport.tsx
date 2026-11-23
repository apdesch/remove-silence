import type { FC, RefObject } from "react";
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  StepBack,
  StepForward,
} from "lucide-react";
import IconButton from "@/components/ui/IconButton";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import TimecodeDisplay from "./TimecodeDisplay";

type TransportProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  timebase: PlaybackTimebase;
  durationSeconds: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepFrames: (count: number) => void;
};

const Transport: FC<TransportProps> = ({
  mediaRef,
  timebase,
  durationSeconds,
  isPlaying,
  onTogglePlay,
  onStepFrames,
}) => (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1">
        <IconButton label="Previous silence" disabled>
          <SkipBack className="size-4" />
        </IconButton>
        <IconButton label="Back one frame" onClick={() => onStepFrames(-1)}>
          <StepBack className="size-4" />
        </IconButton>
        <IconButton label={isPlaying ? "Pause" : "Play"} onClick={onTogglePlay}>
          {isPlaying && <Pause className="size-4" />}
          {!isPlaying && <Play className="size-4" />}
        </IconButton>
        <IconButton label="Forward one frame" onClick={() => onStepFrames(1)}>
          <StepForward className="size-4" />
        </IconButton>
        <IconButton label="Next silence" disabled>
          <SkipForward className="size-4" />
        </IconButton>
      </div>
      <TimecodeDisplay
        mediaRef={mediaRef}
        isPlaying={isPlaying}
        timebase={timebase}
        durationSeconds={durationSeconds}
      />
    </div>
);

export default Transport;
