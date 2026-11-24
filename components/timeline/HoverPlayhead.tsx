import { useEffect, useState, type FC, type RefObject } from "react";
import formatTimecode from "@/lib/format/formatTimecode";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";

type HoverPlayheadProps = {
  scrollRef: RefObject<HTMLDivElement | null>;
  totalFrames: number;
  timebase: PlaybackTimebase;
};

const lineClassName = "pointer-events-none absolute inset-y-0 w-px bg-muted-foreground";
const labelClassName = "absolute top-0.5 left-1 rounded-sm bg-card px-1 font-mono text-[11px] whitespace-nowrap text-muted-foreground";

// FCP-style skimming line, visual only: it follows the mouse (never touch)
// and shows the frame under it. It owns the pointer position, so only this
// line re-renders as the mouse moves.
const HoverPlayhead: FC<HoverPlayheadProps> = ({
  scrollRef,
  totalFrames,
  timebase,
}) => {
  const [fraction, setFraction] = useState<number | null>(null);

  useEffect(() => {
    const element = scrollRef.current;
    const content = element?.firstElementChild;
    if (!element || !(content instanceof HTMLElement)) return;
    const handleMove = (event: PointerEvent) => {
      const isHover = event.pointerType === "mouse" && event.buttons === 0;
      if (!isHover) return setFraction(null);
      const bounds = content.getBoundingClientRect();
      setFraction((event.clientX - bounds.left) / bounds.width);
    };
    const hide = () => setFraction(null);
    element.addEventListener("pointermove", handleMove);
    element.addEventListener("pointerleave", hide);
    element.addEventListener("pointerdown", hide);
    return () => {
      element.removeEventListener("pointermove", handleMove);
      element.removeEventListener("pointerleave", hide);
      element.removeEventListener("pointerdown", hide);
    };
  }, [scrollRef]);

  if (fraction === null) return null;
  const frame = Math.min(Math.floor(fraction * totalFrames), totalFrames);
  const options = { dropFrame: timebase.isDropFrame };
  const start = timebase.startFrame;
  const timecode = formatTimecode(start + frame, timebase.rate, options);
  return (
    <div
      data-testid="hover-playhead"
      className={lineClassName}
      style={{ left: `${fraction * 100}%` }}
    >
      <span className={labelClassName}>{timecode}</span>
    </div>
  );
};

export default HoverPlayhead;
