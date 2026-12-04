"use client";

import { useEffect, useRef } from "react";

import type { FC } from "react";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

import getWaveformColumns from "@/lib/waveform/getWaveformColumns";

import useTheme from "@/components/theme/useTheme";

type WaveformCanvasProps = { peaks: readonly PeakLevel[]; className: string };

const barGap = 1;

// Draws mirrored bars in the canvas's CSS color, so a theme token class
// picks the color. Redraws when the canvas resizes or the theme changes.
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
      const barWidth = Math.max(1, Math.round(2 * ratio));
      const step = barWidth + barGap * ratio;
      const columnCount = Math.floor(canvas.width / step);
      const columns = getWaveformColumns(peaks, columnCount);
      const middle = canvas.height / 2;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = getComputedStyle(canvas).color;
      columns.maximums.forEach((maximum, column) => {
        const minimum = columns.minimums[column] ?? 0;
        const top = middle - maximum * middle;
        const barHeight = Math.max(ratio, (maximum - minimum) * middle);
        context.fillRect(column * step, top, barWidth, barHeight);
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
