import type { PointerEvent } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Sequence } from "@/lib/timeline/buildSequence";
import type { SnapTo } from "./useSnapping";

import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import sequenceToSource from "@/lib/timeline/sequenceToSource";

import useScrubDrag from "@/components/player/tape/useScrubDrag";
import getPointerFraction from "@/components/ui/getPointerFraction";

type RulerScrub = {
  sequence: Sequence;
  snapEdges: number[];
  snapTo: SnapTo;
  rate: FrameRate;
  onSeek: (seconds: number) => void;
};

type RulerEvent = PointerEvent<HTMLDivElement>;

const toSeekSeconds = (ruler: RulerScrub, event: RulerEvent) => {
  const { sequence, snapEdges, snapTo, rate } = ruler;
  const frame = getPointerFraction(event) * sequence.totalFrames;
  const snapped = snapTo(frame, snapEdges, event.shiftKey);
  const source = sequenceToSource(sequence, Math.floor(snapped));
  return frameMiddleSeconds(source, rate);
};

// Dragging the ruler moves the playhead, and with Scrub audio on plays
// the audio under it at the drag's speed.
const useRulerScrub = (ruler: RulerScrub) => {
  return useScrubDrag((event) => {
    const seconds = toSeekSeconds(ruler, event);
    ruler.onSeek(seconds);
    return seconds;
  });
};

export default useRulerScrub;
