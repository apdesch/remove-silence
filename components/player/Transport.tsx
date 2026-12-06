import { Pause, Play, Repeat, SkipForward } from "lucide-react";

import type { FC, ReactNode, RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Sequence } from "@/lib/timeline/buildSequence";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import IconButton from "@/components/ui/IconButton";

import MuteToggle from "./MuteToggle";
import SilenceStepper from "./SilenceStepper";
import SpeedMenu from "./SpeedMenu";
import TimecodeDisplay from "./TimecodeDisplay";
import VolumeControl from "./VolumeControl";

type TransportProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  timebase: PlaybackTimebase;
  sequence: Sequence;
  silences: readonly FrameRange[];
  onSeek: (seconds: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  meterToggle: ReactNode;
};

// One row from tablet up, so resizing never moves the picture above it;
// phones always take two rows, the editing group on the second. A container,
// so the timecode can drop its total when the row is short of room.
const rowClassName = "@container flex items-center gap-2 max-sm:flex-wrap";
const groupClassName = "flex items-center gap-2";
const editGroupClassName = "flex items-center gap-2 max-sm:order-last max-sm:basis-full";
const dividerClassName = "h-5 w-px bg-border max-sm:hidden";
// After a cut the second row holds only this, at its right end.
const phoneMuteRowClassName = "flex basis-full justify-end sm:hidden max-sm:order-last";

const SkipSilencesToggle: FC = () => {
  const { settings, saveSettings } = usePlaybackSettings();
  return (
    <IconButton
      label="Skip silences"
      aria-pressed={settings.skipSilences}
      onClick={() => {
        saveSettings({ ...settings, skipSilences: !settings.skipSilences });
      }}
    >
      <SkipForward className="size-4" />
    </IconButton>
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

// A phone has no room on the first row and no keyboard for M, so its mute
// goes at the end of the second; wider screens have it in VolumeControl.
// The volume meter's toggle sits beside it.
const PhoneMute: FC<{ meterToggle: ReactNode }> = ({ meterToggle }) => (
  <span className="ml-auto flex items-center gap-2 sm:hidden">
    {meterToggle}
    <MuteToggle />
  </span>
);

const Transport: FC<TransportProps> = ({
  mediaRef,
  timebase,
  sequence,
  silences,
  onSeek,
  isPlaying,
  onTogglePlay,
  meterToggle,
}) => (
  <div className={rowClassName}>
    <div className={groupClassName}>
      <IconButton label={isPlaying ? "Pause" : "Play"} onClick={onTogglePlay}>
        {isPlaying && <Pause className="size-4" />}
        {!isPlaying && <Play className="size-4" />}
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
          <PhoneMute meterToggle={meterToggle} />
        </div>
      </>
    )}
    {sequence.isCut && (
      <div className={phoneMuteRowClassName}>
        <PhoneMute meterToggle={meterToggle} />
      </div>
    )}
    <span aria-hidden className={dividerClassName} />
    <div className={groupClassName}>
      <SpeedMenu />
      <VolumeControl />
    </div>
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
