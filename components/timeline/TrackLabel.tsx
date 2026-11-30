import type { FC } from "react";
import { Volume2, VolumeX } from "lucide-react";
import IconButton from "@/components/ui/IconButton";
import describeChannels from "@/lib/media/describeChannels";

type TrackLabelProps = {
  channels: number;
  isMuted: boolean;
  onToggleMute: () => void;
};

const badgeClassName = "rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground";

// The track's speaker is the one mute, as on an editor's track header.
const TrackLabel: FC<TrackLabelProps> = ({
  channels,
  isMuted,
  onToggleMute,
}) => (
  <span className="flex items-center gap-2">
    <span className="text-sm text-foreground">Track 1</span>
    <span className={badgeClassName}>{describeChannels(channels)}</span>
    <IconButton
      label="Mute track"
      aria-pressed={isMuted}
      onClick={onToggleMute}
    >
      {isMuted && <VolumeX className="size-4" />}
      {!isMuted && <Volume2 className="size-4" />}
    </IconButton>
  </span>
);

export default TrackLabel;
