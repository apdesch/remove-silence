import type { RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TrackSelection } from "@/lib/timeline/listTrackItems";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import createUniqueRegion from "@/lib/timeline/edits/createUniqueRegion";

type PlayheadSetup = Readonly<{
  mediaRef: RefObject<HTMLMediaElement | null>;
  rate: FrameRate;
  regions: readonly Region[];
  onEdit: (action: TimelineAction) => void;
  onSelect: (selection: TrackSelection) => void;
}>;

type PlayheadEdits = Readonly<{
  add: () => void;
  split: () => void;
  blade: () => void;
}>;

// Half a second, rounded down to whole frames: 12 at 24 and 25 fps, 15 at
// 30, and 50 hundredths in an audio file.
const halfSecond = ({ numerator, denominator }: FrameRate) => {
  return Math.floor(Math.round(numerator / denominator) / 2);
};

// What a split at the frame selects: the new right half, or the silence
// two halves join back into, so it's plain that something happened.
const afterSplit = (regions: readonly Region[], frame: number) => {
  const inside = regions.some((region) => {
    return region.start < frame && frame < region.end;
  });
  const point = { start: frame, end: frame };
  if (inside) return createUniqueRegion(regions, point).id;
  const left = regions.find((region) => region.end === frame);
  const right = regions.find((region) => region.start === frame);
  return left && right ? left.id : null;
};

// Split region, Add silent region, and B, which splits on a silence and
// adds anywhere else, all at the frame on screen.
const usePlayheadEdits = (setup: PlayheadSetup): PlayheadEdits => {
  const { mediaRef, rate, regions, onEdit, onSelect } = setup;
  const at = () => {
    const media = mediaRef.current;
    return media ? frameAtSeconds(media.currentTime, rate) : null;
  };
  const frames = halfSecond(rate);
  const add = () => {
    const frame = at();
    if (frame !== null) onEdit({ type: "addRegion", frame, frames });
  };
  const split = () => {
    const frame = at();
    if (frame === null) return;
    const id = afterSplit(regions, frame);
    if (id === null) return;
    onEdit({ type: "split", frame });
    onSelect({ kind: "silence", id });
  };
  const blade = () => {
    const frame = at();
    if (frame === null) return;
    const isOnSilence = regions.some((region) => {
      return region.start <= frame && frame < region.end;
    });
    if (isOnSilence) split();
    else add();
  };
  return { add, split, blade };
};

export default usePlayheadEdits;
