import { useState, type PointerEvent } from "react";
import getPointerFraction from "@/components/ui/getPointerFraction";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { Sequence } from "@/lib/timeline/buildSequence";
import sequenceToSource from "@/lib/timeline/sequenceToSource";
import type { SnapTo } from "./useSnapping";

type RulerScrub = {
  sequence: Sequence;
  snapEdges: number[];
  snapTo: SnapTo;
  rate: FrameRate;
  onSeek: (seconds: number) => void;
};
type RulerEvent = PointerEvent<HTMLDivElement>;

// Clicking or dragging the ruler moves the playhead: the pointer becomes a
// sequence frame, snaps to an edge (⇧ skips it), maps to the file and seeks
// to the middle of that frame.
const useRulerScrub = (ruler: RulerScrub) => {
  const { sequence, snapEdges, snapTo, rate, onSeek } = ruler;
  const [isScrubbing, setIsScrubbing] = useState(false);
  const seekToPointer = (event: RulerEvent) => {
    const frame = getPointerFraction(event) * sequence.totalFrames;
    const snapped = snapTo(frame, snapEdges, event.shiftKey);
    const source = sequenceToSource(sequence, Math.floor(snapped));
    onSeek(frameMiddleSeconds(source, rate));
  };
  return {
    onPointerDown: (event: RulerEvent) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsScrubbing(true);
      seekToPointer(event);
    },
    onPointerMove: (event: RulerEvent) => isScrubbing && seekToPointer(event),
    onPointerUp: () => setIsScrubbing(false),
    onPointerCancel: () => setIsScrubbing(false),
  };
};

export default useRulerScrub;
