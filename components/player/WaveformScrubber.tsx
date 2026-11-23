import {
  useState,
  type FC,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import formatPlaybackTime from "@/lib/format/formatPlaybackTime";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";
import useCurrentTime from "./useCurrentTime";

type WaveformScrubberProps = {
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  durationSeconds: number;
  timebase: PlaybackTimebase;
  onSeek: (seconds: number) => void;
  upcomingLayer: ReactNode;
  playedLayer: ReactNode;
};

const scrubberClassName = "absolute inset-x-4 inset-y-6 cursor-pointer touch-pan-y rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-muted";
const playheadClassName = "pointer-events-none absolute -inset-y-3 w-0.5 -translate-x-1/2 rounded-full bg-playhead";
const handleClassName = "absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-playhead";

const keySteps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

const getProgressPercent = (seconds: number, durationSeconds: number) => {
  if (!(durationSeconds > 0) || !Number.isFinite(seconds)) return 0;
  return Math.min(Math.max(seconds / durationSeconds, 0), 1) * 100;
};

const getPointerFraction = (event: PointerEvent<HTMLDivElement>) => {
  const bounds = event.currentTarget.getBoundingClientRect();
  if (bounds.width <= 0) return 0;
  return Math.min(Math.max((event.clientX - bounds.left) / bounds.width, 0), 1);
};

// The waveform is the seek bar: click or tap to jump, drag to scrub, arrow
// keys for a second at a time. Playback carries on if it was running. Only
// this component re-renders each frame; the canvases arrive as layers.
const WaveformScrubber: FC<WaveformScrubberProps> = ({
  mediaRef,
  isPlaying,
  durationSeconds,
  timebase,
  onSeek,
  upcomingLayer,
  playedLayer,
}) => {
  const currentTime = useCurrentTime(mediaRef, isPlaying);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const percent = getProgressPercent(currentTime, durationSeconds);

  const seekToPointer = (event: PointerEvent<HTMLDivElement>) => {
    onSeek(getPointerFraction(event) * durationSeconds);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsScrubbing(true);
    seekToPointer(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = keySteps[event.key];
    const shouldJump = event.key === "Home" || event.key === "End";
    if (step === undefined && !shouldJump) return;
    event.preventDefault();
    if (event.key === "Home") return onSeek(0);
    if (event.key === "End") return onSeek(durationSeconds);
    onSeek(currentTime + (step ?? 0) * (event.shiftKey ? 10 : 1));
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Playhead position"
      aria-valuemin={0}
      aria-valuemax={Math.round(durationSeconds)}
      aria-valuenow={Math.round(currentTime)}
      aria-valuetext={formatPlaybackTime(currentTime, timebase)}
      onPointerDown={handlePointerDown}
      onPointerMove={(event) => isScrubbing && seekToPointer(event)}
      onPointerUp={() => setIsScrubbing(false)}
      onPointerCancel={() => setIsScrubbing(false)}
      onKeyDown={handleKeyDown}
      className={scrubberClassName}
    >
      {upcomingLayer}
      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
      >
        {playedLayer}
      </div>
      <div
        data-testid="playhead"
        className={playheadClassName}
        style={{ left: `${percent}%` }}
      >
        <span className={handleClassName} />
      </div>
    </div>
  );
};

export default WaveformScrubber;
