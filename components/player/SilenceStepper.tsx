import type { FC, RefObject } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import IconButton from "@/components/ui/IconButton";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import findSilenceStep from "@/lib/timeline/findSilenceStep";
import useCurrentTime from "./useCurrentTime";

type SilenceStepperProps = {
  silences: readonly FrameRange[];
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  rate: FrameRate;
  onSeek: (seconds: number) => void;
};

const pillClassName = "flex items-center gap-1 rounded-md border border-border px-1 text-xs text-muted-foreground tabular-nums";

// Marker navigation, kept apart from playback the way NLEs do: the arrows
// jump to the previous or next silence's start. Hidden until detection
// has found silences.
const SilenceStepper: FC<SilenceStepperProps> = ({
  silences,
  mediaRef,
  isPlaying,
  rate,
  onSeek,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  if (silences.length === 0) return null;
  const framesPerSecond = rate.numerator / rate.denominator;
  const toFrame = (seconds: number) => {
    return Math.floor(seconds * framesPerSecond + 1e-6);
  };
  const step = findSilenceStep(silences, toFrame(currentTime));
  // Read the media's position at the click, not the last render: quick
  // clicks land before the previous jump has re-rendered.
  const jump = (direction: "previous" | "next") => {
    const now = toFrame(mediaRef.current?.currentTime ?? currentTime);
    const start = findSilenceStep(silences, now)[direction];
    if (start !== null) onSeek(frameMiddleSeconds(start, rate));
  };
  const number = step.current + 1;
  return (
    <div className={pillClassName}>
      <IconButton
        label="Previous silence"
        disabled={step.previous === null}
        onClick={() => jump("previous")}
      >
        <ChevronLeft className="size-4" />
      </IconButton>
      <span className="max-sm:hidden">
        Silence {number} of {silences.length}
      </span>
      <span className="sm:hidden">
        {number}/{silences.length}
      </span>
      <IconButton
        label="Next silence"
        disabled={step.next === null}
        onClick={() => jump("next")}
      >
        <ChevronRight className="size-4" />
      </IconButton>
    </div>
  );
};

export default SilenceStepper;
