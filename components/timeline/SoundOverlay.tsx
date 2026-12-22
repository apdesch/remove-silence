import type { FC } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";

type SoundOverlayProps = {
  sound: FrameRange;
  index: number;
  totalFrames: number;
  label: string;
  isSelected: boolean;
  isTabStop: boolean;
  onSelect: (sound: FrameRange) => void;
};

// The sound between silences: square corners and a 1 px edge like the
// track's, so the track reads as one waveform.
// Drawn above the silence edges beside it, and inside its box.
const selectedRingClassName = "z-10 ring-2 ring-inset ring-ring";
const soundClassName = "absolute top-[32px] bottom-0 border border-sound-edge bg-sound-fill outline-none focus-visible:ring-2 focus-visible:ring-ring";

const SoundOverlay: FC<SoundOverlayProps> = ({
  sound,
  index,
  totalFrames,
  label,
  isSelected,
  isTabStop,
  onSelect,
}) => {
  const left = (sound.start / totalFrames) * 100;
  const width = ((sound.end - sound.start) / totalFrames) * 100;
  const selectedClassName = isSelected ? selectedRingClassName : "";
  return (
    <button
      type="button"
      aria-label={`Sound ${index + 1}, ${label}`}
      aria-pressed={isSelected}
      tabIndex={isTabStop ? 0 : -1}
      data-overlay-key={`sound-${sound.start}`}
      data-keeps-selection
      onClick={() => onSelect(sound)}
      className={`${soundClassName} ${selectedClassName}`}
      style={{ left: `${left}%`, width: `${width}%` }}
    />
  );
};

export default SoundOverlay;
