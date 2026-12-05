import type { RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";

type SplitSetup = Readonly<{
  mediaRef: RefObject<HTMLMediaElement | null>;
  rate: FrameRate;
  onEdit: (action: TimelineAction) => void;
}>;

// B and the blade button: a split at the start of the frame on screen. The
// element always plays the file itself, so its time is a source frame,
// before a cut and after one.
const useSplitAtPlayhead = ({ mediaRef, rate, onEdit }: SplitSetup) => {
  return () => {
    const media = mediaRef.current;
    if (!media) return;
    onEdit({ type: "split", frame: frameAtSeconds(media.currentTime, rate) });
  };
};

export default useSplitAtPlayhead;
