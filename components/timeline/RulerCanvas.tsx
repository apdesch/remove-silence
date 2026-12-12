"use client";

import { useLayoutEffect, useRef } from "react";

import type { FC, RefObject } from "react";
import type { PlaybackTimebase } from "@/lib/timecode/getPlaybackTimebase";

import getTimebase from "@/lib/timecode/getTimebase";
import chooseRulerStep from "@/lib/timeline/chooseRulerStep";

import useTheme from "@/components/theme/useTheme";

import createPainter from "./painting/createPainter";
import paintRuler from "./painting/paintRuler";
import readContentWidth from "./readContentWidth";

type ScrollRef = RefObject<HTMLDivElement | null>;

type RulerCanvasProps = {
  scrollRef: ScrollRef;
  totalFrames: number;
  timebase: PlaybackTimebase;
};

type RulerTargets = Readonly<{
  canvas: HTMLCanvasElement;
  scroller: HTMLDivElement;
  stepRef: RefObject<number>;
}>;

const canvasClassName = "pointer-events-none absolute inset-x-0 top-0 h-8 w-full";

// The view straight from the scroller, so a paint from a resize, a scroll or
// a render always matches the screen, with no React state in between.
const readView = (scroller: HTMLDivElement, totalFrames: number) => {
  const width = readContentWidth(scroller);
  const pixelsPerFrame = width / Math.max(1, totalFrames);
  const firstFrame = scroller.scrollLeft / pixelsPerFrame;
  const lastFrame = firstFrame + scroller.clientWidth / pixelsPerFrame;
  return { pixelsPerFrame, view: { firstFrame, lastFrame } };
};

const paintInto = (
  targets: RulerTargets,
  totalFrames: number,
  timebase: PlaybackTimebase,
) => {
  const { canvas, scroller, stepRef } = targets;
  const context = canvas.getContext("2d");
  if (!context || readContentWidth(scroller) === 0) return;
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  context.clearRect(0, 0, width, height);
  const { pixelsPerFrame, view } = readView(scroller, totalFrames);
  const majorStep = chooseRulerStep({
    timebase: getTimebase(timebase.rate),
    pixelsPerFrame,
    keptStep: stepRef.current,
  });
  stepRef.current = majorStep;
  const painter = createPainter(canvas, context, ratio);
  paintRuler(painter, {
    timebase,
    view,
    pixelsPerFrame,
    majorStep,
  });
};

// The ruler on a canvas of its own, 32 px tall, repainted on every frame of a
// resize, scroll or zoom: it's small enough to cost well under a
// millisecond, so it stays sharp and exact while the waveform's canvas waits
// for a resize to stop (DECISIONS #123).
const RulerCanvas: FC<RulerCanvasProps> = (props) => {
  const { scrollRef, totalFrames, timebase } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepRef = useRef(0);
  const { themeId, isDark } = useTheme();
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const scroller = scrollRef.current;
    if (!canvas || !scroller) return;
    const targets = { canvas, scroller, stepRef };
    const paint = () => paintInto(targets, totalFrames, timebase);
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(scroller);
    // The zoomed content: a zoom changes its width, not the scroller's.
    const content = scroller.firstElementChild;
    if (content) observer.observe(content);
    scroller.addEventListener("scroll", paint, { passive: true });
    void document.fonts.ready.then(paint);
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", paint);
    };
  }, [scrollRef, totalFrames, timebase, themeId, isDark]);
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-timeline-ruler
      className={canvasClassName}
    />
  );
};

export default RulerCanvas;
