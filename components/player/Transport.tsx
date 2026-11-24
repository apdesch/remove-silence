import type { FC, RefObject } from "react";
import { Pause, Play, Repeat, StepBack, StepForward } from "lucide-react";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import IconButton from "@/components/ui/IconButton";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Sequence } from "@/lib/timeline/buildSequence";
import SilenceStepper from "./SilenceStepper";
import TimecodeDisplay from "./TimecodeDisplay";

type TransportProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  timebase: PlaybackTimebase;
  sequence: Sequence;
  silences: readonly FrameRange[];
  onSeek: (seconds: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepFrames: (count: number) => void;
};

const skipClassName = "rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-coarse:py-2.5";

// Plays past the silences marked for removal, to hear the edit before
// cutting. After a cut the clips already play this way, so it hides.
const SkipSilencesToggle: FC = () => {
  const { settings, saveSettings } = usePlaybackSettings();
  return (
    <button
      type="button"
      aria-pressed={settings.skipSilences}
      onClick={() => {
        saveSettings({ ...settings, skipSilences: !settings.skipSilences });
      }}
      className={skipClassName}
    >
      Skip silences
    </button>
  );
};

const LoopToggle: FC = () => {
  const { settings, saveSettings } = usePlaybackSettings();
  return (
    <IconButton
      label="Loop"
      aria-pressed={settings.loop}
      onClick={() => saveSettings({ ...settings, loop: !settings.loop })}
    >
      <Repeat className="size-4" />
    </IconButton>
  );
};

const Transport: FC<TransportProps> = ({
  mediaRef,
  timebase,
  sequence,
  silences,
  onSeek,
  isPlaying,
  onTogglePlay,
  onStepFrames,
}) => (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1">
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
        <LoopToggle />
        {!sequence.isCut && <SkipSilencesToggle />}
        {!sequence.isCut && (
          <SilenceStepper
            silences={silences}
            mediaRef={mediaRef}
            isPlaying={isPlaying}
            rate={timebase.rate}
            onSeek={onSeek}
          />
        )}
      </div>
      <TimecodeDisplay
        mediaRef={mediaRef}
        isPlaying={isPlaying}
        timebase={timebase}
        sequence={sequence}
      />
    </div>
);

export default Transport;
