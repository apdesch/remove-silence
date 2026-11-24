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

const skipClassName = "inline-flex h-8 items-center rounded-md border border-border px-3 text-sm font-medium whitespace-nowrap text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 pointer-coarse:h-11";
// Two groups (playback, then edit preview) 12 px apart (8 on phones) with
// a divider, controls 4 px apart inside a group, every control 32 px tall
// (44 px on touch screens). Phones keep the timecode beside playback and
// put the edit group on its own row.
const rowClassName = "flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-3";
const groupClassName = "flex items-center gap-1";
const editGroupClassName = "flex items-center gap-1 max-sm:order-last max-sm:basis-full";
const dividerClassName = "h-5 w-px bg-border max-sm:hidden";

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
  <div className={rowClassName}>
    <div className={groupClassName}>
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
    </div>
    {!sequence.isCut && (
      <>
        <span aria-hidden className={dividerClassName} />
        <div className={editGroupClassName}>
          <SkipSilencesToggle />
          <SilenceStepper
            silences={silences}
            mediaRef={mediaRef}
            isPlaying={isPlaying}
            rate={timebase.rate}
            onSeek={onSeek}
          />
        </div>
      </>
    )}
    <div className="ml-auto">
      <TimecodeDisplay
        mediaRef={mediaRef}
        isPlaying={isPlaying}
        timebase={timebase}
        sequence={sequence}
      />
    </div>
  </div>
);

export default Transport;
