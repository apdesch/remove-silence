import type { FC } from "react";
import { Volume2, VolumeX } from "lucide-react";
import * as Popover from "@radix-ui/react-popover";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import IconButton from "@/components/ui/IconButton";
import useCanSetVolume from "./useCanSetVolume";

type VolumeSliderProps = { className: string };

const sliderClassName = "h-8 w-24 cursor-pointer accent-primary";
const popoverClassName = "z-50 rounded-lg border border-border bg-card px-4 py-3 shadow-md";

const VolumeSlider: FC<VolumeSliderProps> = ({ className }) => {
  const { settings, saveSettings } = usePlaybackSettings();
  return (
    <input
      type="range"
      aria-label="Volume"
      min={0}
      max={100}
      value={Math.round(settings.volume * 100)}
      onChange={(event) => {
        const volume = Number(event.target.value) / 100;
        saveSettings({ ...settings, volume });
      }}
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
            <VolumeSlider className="h-11 w-48 accent-primary" />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </span>
  );
};

export default VolumeControl;
