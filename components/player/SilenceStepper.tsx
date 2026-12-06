import { ChevronLeft, ChevronRight } from "lucide-react";

import type { FC, RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import findSilenceStep from "@/lib/timeline/findSilenceStep";

import IconButton from "@/components/ui/IconButton";

import useCurrentTime from "./useCurrentTime";

type SilenceStepperProps = {
  silences: readonly FrameRange[];
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  rate: FrameRate;
  onSeek: (seconds: number) => void;
};

const groupClassName = "inline-flex h-8 items-center rounded-md border border-border p-px text-sm text-muted-foreground tabular-nums pointer-coarse:h-11";

const SilenceStepper: FC<SilenceStepperProps> = ({
  silences,
  mediaRef,
  isPlaying,
  rate,
  onSeek,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  if (silences.length === 0) return null;
  const toFrame = (seconds: number) => frameAtSeconds(seconds, rate);
  const step = findSilenceStep(silences, toFrame(currentTime));
  // Read the media's position at the click, not the last render: quick
  // clicks land before the previous jump has re-rendered.
  const jump = (direction: "previous" | "next") => {
    const now = toFrame(mediaRef.current?.currentTime ?? currentTime);
    const start = findSilenceStep(silences, now)[direction];
    if (start !== null) onSeek(frameMiddleSeconds(start, rate));
  };
  const number = step.current + 1;
  // Wide enough for the largest count, so stepping never changes its width.
  const digits = String(silences.length).length;
  const minWidth = `calc(${digits * 2 + 1}ch + 0.75rem)`;
  return (
    <div role="group" aria-label="Silences" className={groupClassName}>
      <IconButton
        label="Previous silence"
        size="small"
        disabled={step.previous === null}
        onClick={() => jump("previous")}
      >
        <ChevronLeft className="size-4" />
      </IconButton>
      <span aria-hidden className="px-1.5 text-center" style={{ minWidth }}>
        {number}/{silences.length}
      </span>
      <span className="sr-only">
        Silence {number} of {silences.length}
      </span>
      <IconButton
        label="Next silence"
        size="small"
        disabled={step.next === null}
        onClick={() => jump("next")}
      >
        <ChevronRight className="size-4" />
      </IconButton>
    </div>
  );
};

export default SilenceStepper;
