import type { FC } from "react";
import type { SequenceClip } from "@/lib/timeline/buildSequence";
import type { RegionEdge } from "@/lib/timeline/trimRegion";
import TrimHandle from "./TrimHandle";

type CutClipOverlayProps = {
  clip: SequenceClip;
  index: number;
  timelineFrames: number;
  label: string;
  edgeTimecodes: { start: string; end: string };
  isSelected: boolean;
  isTabStop: boolean;
  draggingEdge: RegionEdge | null;
  onSelect: (index: number) => void;
  onTrimPreview: (index: number, edge: RegionEdge, frame: number) => void;
  onTrimRelease: () => void;
  onTrimStep: (index: number, edge: RegionEdge, frames: number) => void;
};

const boxClassName = "absolute top-[22px] bottom-0";
const clipClassName = "absolute inset-0 border-x border-border outline-none focus-visible:ring-2 focus-visible:ring-ring";

const CutClipOverlay: FC<CutClipOverlayProps> = ({
  clip,
  index,
  timelineFrames,
  label,
  edgeTimecodes,
  isSelected,
  isTabStop,
  draggingEdge,
  onSelect,
  onTrimPreview,
  onTrimRelease,
  onTrimStep,
}) => {
  const length = clip.sourceEnd - clip.sourceStart;
  const left = (clip.sequenceStart / timelineFrames) * 100;
  const width = (length / timelineFrames) * 100;
  const selectedClassName = isSelected ? "ring-2 ring-ring" : "";

  const end = clip.sequenceStart + length;
  const handleFor = (edge: RegionEdge) => (
    <TrimHandle
      edge={edge}
      frame={edge === "start" ? clip.sequenceStart : end}
      label={`Trim the ${edge} of clip ${index + 1}`}
      timecode={edgeTimecodes[edge]}
      isDragging={draggingEdge === edge}
      onDrag={(fraction) => {
        onTrimPreview(index, edge, fraction * timelineFrames);
      }}
      onRelease={onTrimRelease}
      onStep={(frames) => onTrimStep(index, edge, frames)}
    />
  );

  return (
    <div
      data-keeps-selection
      className={boxClassName}
      style={{ left: `${left}%`, width: `${width}%` }}
    >
      <button
        type="button"
        aria-label={`Clip ${index + 1}, ${label}`}
        aria-pressed={isSelected}
        tabIndex={isTabStop ? 0 : -1}
        data-overlay-key={`cut-${index}`}
        data-seeks-on-click
        onClick={() => onSelect(index)}
        className={`${clipClassName} ${selectedClassName}`}
      />
      {isSelected && handleFor("start")}
      {isSelected && handleFor("end")}
    </div>
  );
};

export default CutClipOverlay;
