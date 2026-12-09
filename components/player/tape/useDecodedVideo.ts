import { useEffect, useEffectEvent } from "react";

import type { RefObject } from "react";
import type { ReverseIndex } from "@/lib/reverse/decodeVideoIndex";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { CachedRun, RunCache } from "./createRunCache";
import type { TapeClock } from "./createTapeClock";

import pickKeptFrame from "@/lib/reverse/pickKeptFrame";
import frameAtSeconds from "@/lib/timecode/frameAtSeconds";

import createRunCache from "./createRunCache";
import decodeRun from "./decodeRun";
import drawPicture from "./drawPicture";
import measureStage from "./measureStage";

type CanvasRef = RefObject<HTMLCanvasElement | null>;

type DecodedVideo = Readonly<{
  canvasRef: CanvasRef;
  clock: TapeClock;
  index: ReverseIndex | null;
  mediaId: string;
  rate: FrameRate;
  onFailure: () => void;
  onShown: () => void;
}>;

type Shown = Readonly<{
  canvasRef: CanvasRef;
  frame: number;
  isCurrent: () => boolean;
}>;

type Follow = Readonly<{
  canvasRef: CanvasRef;
  clock: TapeClock;
  rate: FrameRate;
  cache: RunCache;
  fail: () => void;
  shown: () => void;
}>;

const setHidden = (canvasRef: CanvasRef, isHidden: boolean) => {
  const canvas = canvasRef.current;
  if (canvas) canvas.hidden = isHidden;
};

// Draws only if the clock still wants this frame: a run decoding late
// must not paint over a newer picture.
const show = async (shown: Shown, cached: CachedRun) => {
  const pictures = await cached.pictures;
  const kept = pickKeptFrame(cached.run.keptFrames, shown.frame);
  const picture = kept === null ? undefined : pictures?.get(kept);
  if (!picture || !shown.isCurrent()) return pictures !== null;
  drawPicture(shown.canvasRef, picture);
  setHidden(shown.canvasRef, false);
  return true;
};

const report = (follow: Follow, isFine: boolean) => {
  if (isFine) return follow.shown();
  follow.fail();
};

const followClock = (follow: Follow) => {
  let wanted: number | null = null;
  const showFrame = (frame: number) => {
    const cached = follow.cache.runFor(frame);
    const isCurrent = () => wanted === frame;
    const shown = { canvasRef: follow.canvasRef, frame, isCurrent };
    if (!cached) return;
    void show(shown, cached).then((isFine) => report(follow, isFine));
  };
  const { clock, rate } = follow;
  return clock.subscribe(() => {
    const seconds = clock.read();
    const frame = seconds === null ? null : frameAtSeconds(seconds, rate);
    if (frame === wanted) return;
    wanted = frame;
    if (frame === null) setHidden(follow.canvasRef, true);
    else showFrame(frame);
  });
};

type DecodedSession = Readonly<{
  canvasRef: CanvasRef;
  clock: TapeClock;
  index: ReverseIndex;
  mediaId: string;
  rate: FrameRate;
  fail: () => void;
  shown: () => void;
}>;

// Pictures are decoded at the stage's size when each run starts, so a
// resized window gets sharp pictures from the next run on.
const cacheRuns = (session: DecodedSession, stage: HTMLElement) => {
  const { index, mediaId } = session;
  return createRunCache(index, (run) => {
    return decodeRun({
      mediaId,
      index,
      run,
      stage: measureStage(stage),
    });
  });
};

const startSession = (session: DecodedSession, stage: HTMLElement) => {
  const { canvasRef, clock, rate, fail, shown } = session;
  const cache = cacheRuns(session, stage);
  const unsubscribe = followClock({
    canvasRef,
    clock,
    rate,
    cache,
    fail,
    shown,
  });
  return () => {
    unsubscribe();
    cache.clear();
    setHidden(canvasRef, true);
  };
};

// WebCodecs pictures, drawn backward on a canvas over the video as the
// tape clock moves. A frame not decoded yet leaves the last picture up,
// so the sound never waits; the canvas hides once the clock is still
// (after the element's handback seek has landed).
const useDecodedVideo = (setup: DecodedVideo) => {
  const { canvasRef, clock, index, mediaId, rate } = setup;
  const fail = useEffectEvent(setup.onFailure);
  const shown = useEffectEvent(setup.onShown);
  useEffect(() => {
    const stage = canvasRef.current?.parentElement;
    if (!index || !stage) return;
    const session = {
      canvasRef,
      clock,
      index,
      mediaId,
      rate,
      fail,
      shown,
    };
    return startSession(session, stage);
  }, [canvasRef, clock, index, mediaId, rate]);
};

export default useDecodedVideo;
