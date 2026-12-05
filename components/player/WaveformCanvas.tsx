"use client";

import { useEffect, useRef } from "react";

import type { FC } from "react";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

import getWaveformColumns from "@/lib/waveform/getWaveformColumns";

import useTheme from "@/components/theme/useTheme";

type WaveformCanvasProps = { peaks: readonly PeakLevel[]; className: string };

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

    const paint = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      const columns = getWaveformColumns(peaks, canvas.width);
      const middle = canvas.height / 2;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = getComputedStyle(canvas).color;
      columns.maximums.forEach((maximum, column) => {
        const minimum = columns.minimums[column] ?? 0;
        const top = middle - maximum * middle;
        const height = Math.max(ratio, (maximum - minimum) * middle);
        context.fillRect(column, top, 1, height);
      });
    };

    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [peaks, themeId, isDark]);

  return <canvas ref={canvasRef} className={className} aria-hidden />;
};

export default WaveformCanvas;
