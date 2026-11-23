import type { FC } from "react";
import formatTimecode from "@/lib/format/formatTimecode";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Region } from "@/lib/timeline/createTimelineDocument";

type RegionOverlayProps = {
  region: Region;
  index: number;
  totalFrames: number;
  timebase: PlaybackTimebase;
  isSelected: boolean;
  onSelect: (id: string) => void;
};

const baseClassName = "absolute top-[22px] bottom-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const removeClassName = "border-x-2 border-silence bg-silence-background hover:bg-silence/25";
const keepClassName = "border-2 border-dashed border-kept-border hover:bg-muted/40";
const handleClassName = "absolute top-1/2 h-6 w-1.5 -translate-y-1/2 rounded-full bg-ring";

const stateClassNames = { remove: removeClassName, keep: keepClassName };
const outcomes = { remove: "will be removed", keep: "will be kept" };

const formatFrame = (frame: number, timebase: PlaybackTimebase) => {
  const options = { dropFrame: timebase.isDropFrame };
  return formatTimecode(timebase.startFrame + frame, timebase.rate, options);
};

const describeRegion = (
  region: Region,
  index: number,
  timebase: PlaybackTimebase,
) => {
  const start = formatFrame(region.start, timebase);
  const end = formatFrame(region.end, timebase);
  return `Silence ${index + 1}, ${start} to ${end}, ${outcomes[region.state]}`;
};

// A real button over the canvas, so regions can be reached with Tab and
// are announced with their timecode and what will happen to them.
const RegionOverlay: FC<RegionOverlayProps> = ({
  region,
  index,
  totalFrames,
  timebase,
  isSelected,
  onSelect,
}) => {
  const left = (region.start / totalFrames) * 100;
  const width = ((region.end - region.start) / totalFrames) * 100;
  const stateClassName = stateClassNames[region.state];
  const selectedClassName = isSelected ? "ring-2 ring-ring" : "";

  return (
    <button
      type="button"
      aria-label={describeRegion(region, index, timebase)}
      aria-pressed={isSelected}
      onClick={() => onSelect(region.id)}
      className={`${baseClassName} ${stateClassName} ${selectedClassName}`}
      style={{ left: `${left}%`, width: `${width}%` }}
    >
      {isSelected && (
        <>
          <span className={`${handleClassName} -left-1`} />
          <span className={`${handleClassName} -right-1`} />
        </>
      )}
    </button>
  );
};

export default RegionOverlay;
