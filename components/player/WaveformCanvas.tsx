"use client";

import { useEffect, useRef } from "react";

import type { FC } from "react";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

import getWaveformColumns from "@/lib/waveform/getWaveformColumns";

import useTheme from "@/components/theme/useTheme";

type WaveformCanvasProps = { peaks: readonly PeakLevel[]; className: string };

const settleDelay = 150;

// Draws one column per device pixel, edge to edge, so each column's minimum
// and maximum join into one continuous shape, like the timeline. Uses the
// canvas's CSS color, so a theme token class picks it. Redraws when the
// canvas resizes or the theme changes.
const WaveformCanvas: FC<WaveformCanvasProps> = ({ peaks, className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { themeId, isDark } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const ratio = () => window.devicePixelRatio || 1;
    const widthOnScreen = () => Math.round(canvas.clientWidth * ratio());
    const isPaintedAtSize = () => {
      const height = Math.round(canvas.clientHeight * ratio());
      return canvas.width === widthOnScreen() && canvas.height === height;
    };
    const paint = () => {
      canvas.width = widthOnScreen();
      canvas.height = Math.round(canvas.clientHeight * ratio());
      const columns = getWaveformColumns(peaks, canvas.width);
      const middle = canvas.height / 2;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = getComputedStyle(canvas).color;
      columns.maximums.forEach((maximum, column) => {
        const high = Math.max(maximum, 0);
        const low = Math.min(columns.minimums[column] ?? 0, 0);
        const top = middle - high * middle;
        const height = Math.max(ratio(), (high - low) * middle);
        context.fillRect(column, top, 1, height);
      });
    };

    paint();
    // A new width (the window being resized) is painted once it stops; until
    // then the browser stretches the last picture, so a drag stays smooth. A
    // new height alone (the timeline dragged taller) is painted at once.
    let timer = 0;
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      if (isPaintedAtSize()) return;
      if (canvas.width === widthOnScreen()) return paint();
      timer = window.setTimeout(paint, settleDelay);
    });
    observer.observe(canvas);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [peaks, themeId, isDark]);

  return <canvas ref={canvasRef} className={className} aria-hidden />;
};

export default WaveformCanvas;
