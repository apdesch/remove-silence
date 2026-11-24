import type { FC, KeyboardEvent, PointerEvent } from "react";
import usePointerFraction from "@/components/ui/usePointerFraction";
import type { RegionEdge } from "@/lib/timeline/trimRegion";

type TrimHandleProps = {
  edge: RegionEdge;
  frame: number;
  label: string;
  timecode: string;
  isDragging: boolean;
  onDrag: (fraction: number, isSnapOff: boolean) => void;
  onRelease: () => void;
  onStep: (frames: number) => void;
};

const handleClassName = "absolute inset-y-0 z-10 flex w-3 -translate-x-1/2 cursor-ew-resize touch-none items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:w-8";
const barClassName = "h-6 w-1.5 rounded-full bg-ring";
const timecodeClassName = "pointer-events-none absolute -top-6 rounded bg-foreground px-1 font-mono text-[10px] whitespace-nowrap text-background tabular-nums";

const keySteps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

const TrimHandle: FC<TrimHandleProps> = ({
  edge,
  frame,
  label,
  timecode,
  isDragging,
  onDrag,
  onRelease,
  onStep,
}) => {
  const toFraction = usePointerFraction();
  // The fraction is across the whole track: the handle sits in the region's
  // box, which sits in the track.
  const dragToPointer = (event: PointerEvent<HTMLSpanElement>) => {
    const track = event.currentTarget.parentElement?.parentElement;
    if (!track) return;
    onDrag(toFraction(track, event.clientX), event.shiftKey);
  };

  const handlePointerDown = (event: PointerEvent<HTMLSpanElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragToPointer(event);
  };

  const handlePointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    const isHeld = event.currentTarget.hasPointerCapture(event.pointerId);
    if (isHeld) dragToPointer(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    const step = keySteps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    onStep(step * (event.shiftKey ? 10 : 1));
  };

  return (
    <span
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={frame}
      aria-valuetext={timecode}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onKeyDown={handleKeyDown}
      className={handleClassName}
      style={{ left: edge === "start" ? "0%" : "100%" }}
    >
      <span className={barClassName} />
      {isDragging && <span className={timecodeClassName}>{timecode}</span>}
    </span>
  );
};

export default TrimHandle;
