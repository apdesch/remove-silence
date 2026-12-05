import type { FC } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";

type ClipOverlayProps = {
  clip: FrameRange;
  index: number;
  totalFrames: number;
  label: string;
  isSelected: boolean;
  isTabStop: boolean;
  onSelect: (clip: FrameRange) => void;
};

// Clips touch, each with its own 1 px edge and rounded corners, so every cut
// (a removed silence or a blade split) shows as two edges with a notch.
const clipClassName = "absolute top-[22px] bottom-0 rounded-md border border-clip-edge bg-clip-fill outline-none focus-visible:ring-2 focus-visible:ring-ring";

const ClipOverlay: FC<ClipOverlayProps> = ({
  clip,
  index,
  totalFrames,
  label,
  isSelected,
  isTabStop,
  onSelect,
}) => {
  const left = (clip.start / totalFrames) * 100;
  const width = ((clip.end - clip.start) / totalFrames) * 100;
  const selectedClassName = isSelected ? "ring-2 ring-ring" : "";
  return (
    <button
      type="button"
      aria-label={`Clip ${index + 1}, ${label}`}
      aria-pressed={isSelected}
      tabIndex={isTabStop ? 0 : -1}
      data-overlay-key={`clip-${clip.start}`}
      data-keeps-selection
      onClick={() => onSelect(clip)}
      className={`${clipClassName} ${selectedClassName}`}
      style={{ left: `${left}%`, width: `${width}%` }}
    />
  );
};

export default ClipOverlay;
