"use client";

import {
  useRef,
  useState,
  type FC,
  type PointerEvent,
  type ReactNode,
} from "react";

type DetectionBottomSheetProps = { summary: string; children: ReactNode };

const sheetClassName = "fixed inset-x-0 bottom-0 z-30 flex max-h-[75dvh] flex-col rounded-t-2xl border-t border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-lg";
const handleClassName = "flex w-full flex-col items-center gap-2 px-4 pt-2 pb-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";
const dragThreshold = 30;

// Phones: Detection lives in a sheet that peeks with the result line. Tap
// the handle or drag it up to open the sliders, down to tuck them away.
const DetectionBottomSheet: FC<DetectionBottomSheetProps> = ({
  summary,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dragStart = useRef<number | null>(null);
  const wasDragged = useRef(false);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    dragStart.current = event.clientY;
  };

  // A drag decides open or closed by its direction; the click that follows
  // it is then ignored. A plain tap, Enter or Space toggles.
  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const start = dragStart.current;
    dragStart.current = null;
    if (start === null) return;
    const distance = event.clientY - start;
    wasDragged.current = Math.abs(distance) > dragThreshold;
    if (wasDragged.current) setIsOpen(distance < 0);
  };

  const handleClick = () => {
    if (!wasDragged.current) setIsOpen(!isOpen);
    wasDragged.current = false;
  };

  return (
    <div className={sheetClassName}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="detection-sheet-body"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
        className={`${handleClassName} touch-none`}
      >
        <span className="h-1 w-10 rounded-full bg-border" aria-hidden />
        <span className="flex w-full items-center justify-between">
          <span className="font-semibold">Detection</span>
          <span className="text-muted-foreground">{summary}</span>
        </span>
      </button>
      {isOpen && (
        <div id="detection-sheet-body" className="overflow-y-auto px-4 pb-4">
          {children}
        </div>
      )}
    </div>
  );
};

export default DetectionBottomSheet;
