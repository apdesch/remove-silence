import { useState, type PointerEvent } from "react";
import usePointerFraction from "@/components/ui/usePointerFraction";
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

const toSeekSeconds = (
  ruler: RulerScrub,
  fraction: number,
  isSnapOff: boolean,
) => {
  const { sequence, snapEdges, snapTo, rate } = ruler;
  const frame = fraction * sequence.totalFrames;
  const snapped = snapTo(frame, snapEdges, isSnapOff);
  const source = sequenceToSource(sequence, Math.floor(snapped));
  return frameMiddleSeconds(source, rate);
};

const useRulerScrub = (ruler: RulerScrub) => {
  const [isScrubbing, setIsScrubbing] = useState(false);
  const toFraction = usePointerFraction();
  const seekToPointer = (event: RulerEvent) => {
    const fraction = toFraction(event.currentTarget, event.clientX);
    ruler.onSeek(toSeekSeconds(ruler, fraction, event.shiftKey));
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
