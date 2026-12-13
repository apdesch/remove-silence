import { Columns2, SquarePlus } from "lucide-react";
import { useEffect, useState } from "react";

import type { FC, RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Region } from "@/lib/timeline/createTimelineDocument";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";

import useCurrentTime from "@/components/player/useCurrentTime";
import IconButton from "@/components/ui/IconButton";

type EditControlsProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  rate: FrameRate;
  regions: readonly Region[];
  totalFrames: number;
  onSplit: () => void;
  onAdd: () => void;
};

// The button shows Split anywhere on a silence and Add over sound, so it
// changes only at a silence's edges. Its first frame has nothing to split:
// disabled when paused, but never while playing, where a one-frame dim
// would look like a glitch (a press there does nothing). The file's end
// is the last silence's right edge, or past the last sound: nothing to
// split or add there.
const findPlayheadState = (
  regions: readonly Region[],
  frame: number,
  totalFrames: number,
) => {
  const isAtEnd = frame >= totalFrames;
  const isInside = regions.some((region) => {
    return region.start < frame && frame < region.end;
  });
  const isJoin = regions.some((region) => region.end === frame)
    && regions.some((region) => region.start === frame);
  const isSilent = regions.some((region) => {
    const isUnder = region.start <= frame && frame < region.end;
    return isUnder || (isAtEnd && region.end >= totalFrames);
  });
  return { isSilent, canSplit: isInside || isJoin, canAdd: !isAtEnd };
};

// While playing, the icon changes only once the playhead has stayed on
// the other side for a moment: Skip silences lands a frame or two inside
// each silence before jumping, which would flash the other icon.
const steadyMilliseconds = 150;

const useSteadySilent = (isSilent: boolean, isPlaying: boolean) => {
  const [steady, setSteady] = useState(isSilent);
  useEffect(() => {
    const delay = isPlaying ? steadyMilliseconds : 0;
    const timer = setTimeout(() => setSteady(isSilent), delay);
    return () => clearTimeout(timer);
  }, [isSilent, isPlaying]);
  return isPlaying ? steady : isSilent;
};

const EditControls: FC<EditControlsProps> = (props) => {
  const { mediaRef, isPlaying, rate, regions, onSplit, onAdd } = props;
  const frame = frameAtSeconds(useCurrentTime(mediaRef, isPlaying), rate);
  const state = findPlayheadState(regions, frame, props.totalFrames);
  const { canSplit, canAdd } = state;
  const isSilent = useSteadySilent(state.isSilent, isPlaying);
  if (!isSilent) {
    const isAddOff = !canAdd && !isPlaying;
    const addLabel = isAddOff
      ? "Add silent region (nothing to add here)"
      : "Add silent region";
    return (
      <IconButton
        label={addLabel}
        onClick={onAdd}
        disabled={isAddOff}
      >
        <SquarePlus className="size-4" />
      </IconButton>
    );
  }
  const isOff = !canSplit && !isPlaying;
  return (
    <IconButton
      label={isOff ? "Split region (nothing to split here)" : "Split region"}
      onClick={onSplit}
      disabled={isOff}
    >
      <Columns2 className="size-4" />
    </IconButton>
  );
};

export default EditControls;
