import type { FC } from "react";
import type { UploadedAudio } from "@/lib/media/uploadMedia";

import describeChannels from "@/lib/media/describeChannels";

import TrackLabel from "./TrackLabel";

type TimelineHeadingProps = { audio: UploadedAudio };

const badgeClassName = "relative max-w-60 truncate rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground";

// The heading names the panel, as Detection's does, and the badges say
// what the track holds and, in a file with several, which one it is.
// Phones keep one badge, for the tools' room.
const TimelineHeading: FC<TimelineHeadingProps> = ({ audio }) => {
  const { channels, trackCount, trackName } = audio;
  const hasSeveralTracks = trackCount > 1;
  const phoneClassName = hasSeveralTracks ? "max-sm:hidden" : "";
  return (
    <span className="flex shrink-0 items-center gap-2">
      <h2 className="text-base font-semibold text-foreground max-sm:hidden">
        Timeline
      </h2>
      <span className={`${badgeClassName} ${phoneClassName}`}>
        {describeChannels(channels)}
      </span>
      {hasSeveralTracks && (
        <span title={trackName ?? undefined} className={badgeClassName}>
          <TrackLabel trackCount={trackCount} trackName={trackName} />
        </span>
      )}
    </span>
  );
};

export default TimelineHeading;
