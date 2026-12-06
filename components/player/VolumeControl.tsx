import * as Popover from "@radix-ui/react-popover";
import { Volume2, VolumeX } from "lucide-react";
import { useContext, useRef } from "react";

import type { FC } from "react";
import type { Mute } from "./MuteContext";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import IconButton from "@/components/ui/IconButton";

import MuteContext from "./MuteContext";
import useCanSetVolume from "./useCanSetVolume";

type MuteToggleProps = { mute: Mute };

const popoverClassName = "z-50 flex flex-col items-center gap-2 rounded-lg border border-border bg-card px-1.5 pt-3 pb-1.5 shadow-md";
const sliderClassName = "h-32 w-8 cursor-pointer rounded-full accent-primary [direction:rtl] [writing-mode:vertical-lr] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-40 pointer-coarse:w-11";
const levelClassName = "w-10 text-center text-xs text-muted-foreground tabular-nums";

// A drag (or keys, from focus) that ends at 0 remembers where it started,
// so unmuting goes back to 25% rather than full.
const VolumeSlider: FC = () => {
  const { settings, saveSettings } = usePlaybackSettings();
  const startVolume = useRef(settings.volume);
  const markStart = () => {
    if (settings.volume > 0) startVolume.current = settings.volume;
  };
  const changeTo = (volume: number) => {
    const isSilenced = volume === 0 && startVolume.current > 0;
    const before = isSilenced
      ? startVolume.current
      : settings.volumeBeforeSilence;
    saveSettings({ ...settings, volume, volumeBeforeSilence: before });
  };
  return (
    <input
      type="range"
      aria-label="Volume"
      aria-orientation="vertical"
      min={0}
      max={100}
      value={Math.round(settings.volume * 100)}
      onFocus={markStart}
      onPointerDown={markStart}
      onChange={(event) => changeTo(Number(event.target.value) / 100)}
      className={sliderClassName}
    />
  );
};

// Shows pressed whenever nothing can be heard: muted, or the slider at 0,
// where a press brings back the level the drag to 0 started from.
const MuteToggle: FC<MuteToggleProps> = ({ mute }) => {
  const { settings, saveSettings } = usePlaybackSettings();
  const isSilent = mute.isMuted || settings.volume === 0;
  const toggle = () => {
    if (mute.isMuted || settings.volume > 0) return mute.toggleMute();
    saveSettings({ ...settings, volume: settings.volumeBeforeSilence });
  };
  return (
    <IconButton label="Mute" aria-pressed={isSilent} onClick={toggle}>
      {isSilent && <VolumeX className="size-4" />}
      {!isSilent && <Volume2 className="size-4" />}
    </IconButton>
  );
};

// A speaker button opens the slider and the mute, so the transport stays
// one row. Phones have their own volume buttons and no room, and iPhone
// and iPad Safari ignore a media element's volume: neither shows it.
const VolumeControl: FC = () => {
  const canSetVolume = useCanSetVolume();
  const mute = useContext(MuteContext);
  const { volume } = usePlaybackSettings().settings;
  if (!canSetVolume) return null;
  const isSilent = volume === 0 || mute?.isMuted === true;
  return (
    <span className="contents max-sm:hidden">
      <Popover.Root>
        <Popover.Trigger asChild>
          <IconButton label="Volume">
            {isSilent && <VolumeX className="size-4" />}
            {!isSilent && <Volume2 className="size-4" />}
          </IconButton>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            sideOffset={4}
            className={popoverClassName}
          >
            <VolumeSlider />
            <span className={levelClassName}>{Math.round(volume * 100)}%</span>
            {mute && <span aria-hidden className="h-px w-7 bg-border" />}
            {mute && <MuteToggle mute={mute} />}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </span>
  );
};

export default VolumeControl;
