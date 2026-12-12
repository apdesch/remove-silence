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
  onSplit: () => void;
  onAdd: () => void;
};

// The button shows Split anywhere on a silence and Add over sound, so it
// changes only at a silence's edges. Its first frame has nothing to split:
// disabled when paused, but never while playing, where a one-frame dim
// would look like a glitch (a press there does nothing).
const findPlayheadState = (regions: readonly Region[], frame: number) => {
  const isInside = regions.some((region) => {
    return region.start < frame && frame < region.end;
  });
  const isJoin = regions.some((region) => region.end === frame)
    && regions.some((region) => region.start === frame);
  const isSilent = regions.some((region) => {
    return region.start <= frame && frame < region.end;
  });
  return { isSilent, canSplit: isInside || isJoin };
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
  const { isSilent: isOnSilence, canSplit } = findPlayheadState(regions, frame);
  const isSilent = useSteadySilent(isOnSilence, isPlaying);
  if (!isSilent) {
    return (
      <IconButton label="Add silent region" onClick={onAdd}>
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
