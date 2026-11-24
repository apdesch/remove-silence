import type { FC } from "react";
import formatTimecode from "@/lib/format/formatTimecode";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { RegionEdge } from "@/lib/timeline/trimRegion";
import TrimHandle from "./TrimHandle";

type TrimRequest = { id: string; edge: RegionEdge; frame: number };
type RegionOverlayProps = {
  region: Region;
  index: number;
  totalFrames: number;
  timebase: PlaybackTimebase;
  isSelected: boolean;
  draggingEdge: RegionEdge | null;
  onSelect: (id: string) => void;
  onTrimPreview: (request: TrimRequest, isSnapOff: boolean) => void;
  onTrimRelease: () => void;
  onTrim: (request: TrimRequest) => void;
};

const boxClassName = "absolute top-[22px] bottom-0";
const regionClassName = "absolute inset-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const removeClassName = "border-x-2 border-silence bg-silence-background hover:bg-silence/25";
const keepClassName = "border-2 border-dashed border-kept-border hover:bg-muted/40";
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

// One silence: a real button (Tab reaches it, screen readers announce it)
// and, when selected, a trim handle on each edge.
const RegionOverlay: FC<RegionOverlayProps> = ({
  region,
  index,
  totalFrames,
  timebase,
  isSelected,
  draggingEdge,
  onSelect,
  onTrimPreview,
  onTrimRelease,
  onTrim,
}) => {
  const left = (region.start / totalFrames) * 100;
  const width = ((region.end - region.start) / totalFrames) * 100;
  const selectedClassName = isSelected ? "ring-2 ring-ring" : "";
  const buttonClassName = [
    regionClassName,
    stateClassNames[region.state],
    selectedClassName,
  ].join(" ");

  const handleFor = (edge: RegionEdge) => {
    const frame = edge === "start" ? region.start : region.end;
    const preview = (fraction: number, isSnapOff: boolean) => {
      const request = { id: region.id, edge, frame: fraction * totalFrames };
      onTrimPreview(request, isSnapOff);
    };
    const step = (frames: number) => {
      onTrim({ id: region.id, edge, frame: frame + frames });
    };
    return (
      <TrimHandle
        edge={edge}
        frame={frame}
        label={`Trim the ${edge} of silence ${index + 1}`}
        timecode={formatFrame(frame, timebase)}
        isDragging={draggingEdge === edge}
        onDrag={preview}
        onRelease={onTrimRelease}
        onStep={step}
      />
    );
  };

  return (
    <div
      className={boxClassName}
      style={{ left: `${left}%`, width: `${width}%` }}
    >
      <button
        type="button"
        aria-label={describeRegion(region, index, timebase)}
        aria-pressed={isSelected}
        onClick={() => onSelect(region.id)}
        className={buttonClassName}
      />
      {isSelected && handleFor("start")}
      {isSelected && handleFor("end")}
    </div>
  );
};

export type { TrimRequest };
export default RegionOverlay;
