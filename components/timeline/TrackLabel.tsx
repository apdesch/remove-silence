import type { FC } from "react";

import describeTrack from "@/lib/media/describeTrack";

type TrackLabelProps = { trackCount: number; trackName: string | null };

// Screen readers get the same words at every width.
const TrackLabel: FC<TrackLabelProps> = ({ trackCount, trackName }) => {
  const { full, short, tiny } = describeTrack(trackCount);
  return (
    <>
      <span className="sr-only">{full}</span>
      <span aria-hidden className="sm:hidden">{tiny}</span>
      <span aria-hidden className="max-sm:hidden lg:hidden">{short}</span>
      <span aria-hidden className="max-lg:hidden">
        {trackName ? `${full} · ${trackName}` : full}
      </span>
    </>
  );
};

export default TrackLabel;
