import type { FC } from "react";

import describeChannels from "@/lib/media/describeChannels";

type TimelineHeadingProps = { channels: number };

const badgeClassName = "rounded-full border border-border px-2 py-0.5 text-xs whitespace-nowrap text-muted-foreground";

// There's only ever one track, so the heading names the panel, as
// Detection's does, and the badge says what the track holds. Phones keep
// the badge alone, for the tools' room.
const TimelineHeading: FC<TimelineHeadingProps> = ({ channels }) => (
  <span className="flex shrink-0 items-center gap-2">
    <h2 className="text-base font-semibold text-foreground max-sm:hidden">
      Timeline
    </h2>
    <span className={badgeClassName}>{describeChannels(channels)}</span>
  </span>
);

export default TimelineHeading;
