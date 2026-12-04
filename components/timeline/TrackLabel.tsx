import { Volume2, VolumeX } from "lucide-react";

import type { FC } from "react";

import describeChannels from "@/lib/media/describeChannels";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import IconButton from "@/components/ui/IconButton";

type TrackLabelProps = {
  channels: number;
  isMuted: boolean;
  onToggleMute: () => void;
};

const badgeClassName = "rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground";

// The track's speaker is the one mute, as on an editor's track header. It
// shows pressed and crossed out whenever nothing can be heard: muted, or
// the volume slider at 0, where a press brings back the level the drag
// to 0 started from.
const TrackLabel: FC<TrackLabelProps> = ({
  channels,
  isMuted,
  onToggleMute,
}) => {
  const { settings, saveSettings } = usePlaybackSettings();
  const isSilent = isMuted || settings.volume === 0;
  const toggle = () => {
    if (isMuted || settings.volume > 0) return onToggleMute();
    saveSettings({ ...settings, volume: settings.volumeBeforeSilence });
  };
  return (
    <span className="flex items-center gap-2">
      <span className="text-sm text-foreground">Track 1</span>
      <span className={badgeClassName}>{describeChannels(channels)}</span>
      <IconButton
        label="Mute track"
        aria-pressed={isSilent}
        onClick={toggle}
      >
        {isSilent && <VolumeX className="size-4" />}
        {!isSilent && <Volume2 className="size-4" />}
      </IconButton>
    </span>
  );
};

export default TrackLabel;
