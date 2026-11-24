import type { FC } from "react";
import describeChannels from "@/lib/media/describeChannels";

type TrackLabelProps = { channels: number };

const badgeClassName = "rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground";

const TrackLabel: FC<TrackLabelProps> = ({ channels }) => (
  <span className="flex items-center gap-2">
    <span className="text-sm text-foreground">Track 1</span>
    <span className={badgeClassName}>{describeChannels(channels)}</span>
  </span>
);

export default TrackLabel;
