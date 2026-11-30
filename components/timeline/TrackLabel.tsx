import type { FC } from "react";
import { Volume2, VolumeX } from "lucide-react";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import IconButton from "@/components/ui/IconButton";
import describeChannels from "@/lib/media/describeChannels";

type TrackLabelProps = {
  channels: number;
  isMuted: boolean;
  onToggleMute: () => void;
};

const badgeClassName = "rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground";

// The track's speaker is the one mute, as on an editor's track header. It
// shows crossed out whenever nothing can be heard: muted, or the volume
// slider at 0. Only mute presses it.
const TrackLabel: FC<TrackLabelProps> = ({
  channels,
  isMuted,
  onToggleMute,
}) => {
  const { volume } = usePlaybackSettings().settings;
  const isSilent = isMuted || volume === 0;
  return (
    <span className="flex items-center gap-2">
      <span className="text-sm text-foreground">Track 1</span>
      <span className={badgeClassName}>{describeChannels(channels)}</span>
      <IconButton
        label="Mute track"
        aria-pressed={isMuted}
        onClick={onToggleMute}
      >
        {isSilent && <VolumeX className="size-4" />}
        {!isSilent && <Volume2 className="size-4" />}
      </IconButton>
    </span>
  );
};

export default TrackLabel;
