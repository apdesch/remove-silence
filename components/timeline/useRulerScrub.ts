import type { PointerEvent } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { SnapTo } from "./useSnapping";

import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";

import useScrubDrag from "@/components/player/tape/useScrubDrag";

type RulerScrub = {
  totalFrames: number;
  snapEdges: number[];
  snapTo: SnapTo;
  rate: FrameRate;
  onSeek: (seconds: number) => void;
};

type RulerEvent = PointerEvent<HTMLElement>;

// Across the whole track, so the ruler and the playhead's grab strip, a
// narrow box at the playhead, place the pointer the same way.
const getPointerFraction = (event: RulerEvent) => {
  const track = event.currentTarget.closest("[data-track-content]");
  const bounds = (track ?? event.currentTarget).getBoundingClientRect();
  if (bounds.width <= 0) return 0;
  const fraction = (event.clientX - bounds.left) / bounds.width;
  return Math.min(Math.max(fraction, 0), 1);
};

const toSeekSeconds = (ruler: RulerScrub, event: RulerEvent) => {
  const { totalFrames, snapEdges, snapTo, rate } = ruler;
  const frame = getPointerFraction(event) * totalFrames;
  const snapped = snapTo(frame, snapEdges, event.shiftKey);
  return frameMiddleSeconds(Math.floor(snapped), rate);
};

// Where the pointer is in the file, between frames and unsnapped: the
// scrub tape chases this, so a slow drag plays smoothly instead of a
// frame at a time.
const toExactSeconds = (ruler: RulerScrub, event: RulerEvent) => {
  const { totalFrames, rate } = ruler;
  const frame = getPointerFraction(event) * totalFrames;
  return (frame * rate.denominator) / rate.numerator;
};

// Dragging the ruler moves the playhead, and with Scrub audio on plays
// the audio under it at the drag's speed.
const useRulerScrub = (ruler: RulerScrub) => {
  return useScrubDrag({
    toSeconds: (event) => toSeekSeconds(ruler, event),
    toExactSeconds: (event) => toExactSeconds(ruler, event),
    onSeek: ruler.onSeek,
  });
};

export default useRulerScrub;
