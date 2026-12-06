import { useContext, useEffect, useRef } from "react";

import type { RefObject } from "react";
import type { TapeClock } from "@/components/player/tape/createTapeClock";
import type { MeterSettings } from "./createMeterEngine";

import TapeClockContext from "@/components/player/tape/TapeClockContext";

import createMeterEngine from "./createMeterEngine";

type MeterRefs = Readonly<{
  canvasRef: RefObject<HTMLCanvasElement | null>;
  mediaRef: RefObject<HTMLMediaElement | null>;
}>;

// Seeks, scrubs, frame steps and play start the meter's loop again.
const mediaEvents: readonly string[] = [
  "seeking",
  "seeked",
  "timeupdate",
  "play",
  "loadedmetadata",
];

// Starts the meter whenever the playhead may have moved; returns the
// cleanup.
const listenForMoves = (
  media: HTMLMediaElement,
  clock: TapeClock | null,
  start: () => void,
) => {
  for (const name of mediaEvents) media.addEventListener(name, start);
  const stopTape = clock?.subscribe(start);
  return () => {
    stopTape?.();
    for (const name of mediaEvents) media.removeEventListener(name, start);
  };
};

// The settings as of the last render, and a repaint when they change.
const useLatestSettings = (settings: MeterSettings) => {
  const latest = useRef(settings);
  const startRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    latest.current = settings;
    startRef.current();
  });
  return { latest, startRef };
};

// Runs the meter's engine for this canvas and media element, with the
// latest settings read each frame instead of restarting it on each render.
// The canvas is sized on resize, to its box in device pixels.
const useMeterLoop = (refs: MeterRefs, settings: MeterSettings) => {
  const { latest, startRef } = useLatestSettings(settings);
  const clock = useContext(TapeClockContext);
  useEffect(() => {
    const canvas = refs.canvasRef.current;
    const context = canvas?.getContext("2d");
    const media = refs.mediaRef.current;
    if (!canvas || !context || !media) return;
    const source = { media, clock, read: () => latest.current };
    const engine = createMeterEngine(canvas, context, source);
    const resize = new ResizeObserver(() => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      engine.start();
    });
    resize.observe(canvas);
    const stopListening = listenForMoves(media, clock, engine.start);
    startRef.current = engine.start;
    return () => {
      engine.stop();
      resize.disconnect();
      stopListening();
    };
  }, [refs.canvasRef, refs.mediaRef, clock, latest, startRef]);
};

export default useMeterLoop;
