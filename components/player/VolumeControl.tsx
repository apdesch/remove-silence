import * as Popover from "@radix-ui/react-popover";
import { Volume2, VolumeX } from "lucide-react";
import { useRef } from "react";

import type { FC } from "react";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import IconButton from "@/components/ui/IconButton";

import useCanSetVolume from "./useCanSetVolume";

type VolumeSliderProps = { className: string };

const sliderClassName = "h-8 w-24 cursor-pointer rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none accent-primary";
const popoverSliderClassName = "h-11 w-48 rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none accent-primary";
const popoverClassName = "z-50 rounded-lg border border-border bg-card px-4 py-3 shadow-md";

// A drag (or keys, from focus) that ends at 0 remembers where it started,
// so unmuting goes back to 25% rather than full.
const VolumeSlider: FC<VolumeSliderProps> = ({ className }) => {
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
      min={0}
      max={100}
      value={Math.round(settings.volume * 100)}
      onFocus={markStart}
      onPointerDown={markStart}
      onChange={(event) => changeTo(Number(event.target.value) / 100)}
      className={className}
    />
  );
};

// With a mouse, the slider sits in the transport; on touch screens a
// speaker button opens it, to keep the row short. Phones have their own
// volume buttons and no room, so they show neither. It never mutes: the
// track header's speaker does.
const VolumeControl: FC = () => {
  const canSetVolume = useCanSetVolume();
  const { volume } = usePlaybackSettings().settings;
  if (!canSetVolume) return null;
  return (
    <span className="contents max-sm:hidden">
      <VolumeSlider className={`${sliderClassName} pointer-coarse:hidden`} />
      <Popover.Root>
        <span className="contents pointer-fine:hidden">
          <Popover.Trigger asChild>
            <IconButton label="Volume">
              {volume === 0 && <VolumeX className="size-4" />}
              {volume > 0 && <Volume2 className="size-4" />}
            </IconButton>
          </Popover.Trigger>
        </span>
        <Popover.Portal>
          <Popover.Content sideOffset={4} className={popoverClassName}>
            <VolumeSlider className={popoverSliderClassName} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </span>
  );
};

export default VolumeControl;
