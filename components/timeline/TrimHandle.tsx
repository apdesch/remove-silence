import type { FC, KeyboardEvent, PointerEvent } from "react";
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

const handleClassName = "absolute inset-y-0 z-20 flex w-3 -translate-x-1/2 cursor-ew-resize touch-none items-center justify-center outline-none [--half:6px] focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:w-8 pointer-coarse:[--half:16px]";

// On a box narrower than two handles, each handle's inner half stops at the
// box's middle (50cqw), so a press goes to the nearer edge. Not while
// dragging, so the timecode above the handle shows whole.
const startHalfClassName = "[clip-path:inset(-48px_max(0px,calc(var(--half)-50cqw))_-48px_-48px)]";
const endHalfClassName = "[clip-path:inset(-48px_-48px_-48px_max(0px,calc(var(--half)-50cqw)))]";

const nearerHalfClassName: Record<RegionEdge, string> = {
  start: startHalfClassName,
  end: endHalfClassName,
};

const barClassName = "h-6 w-1.5 rounded-full bg-ring";
const timecodeClassName = "pointer-events-none absolute -top-6 rounded bg-foreground px-1 font-mono text-[10px] whitespace-nowrap text-background tabular-nums";

const keySteps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

// How far across the whole track the pointer is (the handle sits in the
// region's box, which sits in the track).
const readTrackFraction = (event: PointerEvent<HTMLSpanElement>) => {
  const track = event.currentTarget.parentElement?.parentElement;
  const bounds = track?.getBoundingClientRect();
  if (!bounds || bounds.width <= 0) return 0;
  return (event.clientX - bounds.left) / bounds.width;
};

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
  const halfClassName = nearerHalfClassName[edge];
  const handlePointerDown = (event: PointerEvent<HTMLSpanElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    onDrag(readTrackFraction(event), event.shiftKey);
  };

  const handlePointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    const isHeld = event.currentTarget.hasPointerCapture(event.pointerId);
    if (isHeld) onDrag(readTrackFraction(event), event.shiftKey);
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
      className={`${handleClassName} ${isDragging ? "" : halfClassName}`}
      style={{ left: edge === "start" ? "0%" : "100%" }}
    >
      <span className={barClassName} />
      {isDragging && <span className={timecodeClassName}>{timecode}</span>}
    </span>
  );
};

export default TrimHandle;
