"use client";

import { useRef } from "react";

import type { FC, RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

import useTheme from "@/components/theme/useTheme";

import useMeterLoop from "./useMeterLoop";

type VolumeMeterProps = {
  lanes: readonly (readonly PeakLevel[])[];
  mediaRef: RefObject<HTMLMediaElement | null>;
  isPlaying: boolean;
  rate: FrameRate;
  totalFrames: number;
  thresholdDb: number;
};

// The file's own level at the playhead, one bar per lane, drawn on a
// canvas (DESIGN_SPEC §8, Volume meter).
const VolumeMeter: FC<VolumeMeterProps> = ({
  lanes,
  mediaRef,
  isPlaying,
  rate,
  totalFrames,
  thresholdDb,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { themeId, isDark } = useTheme();
  const frameSeconds = rate.denominator / rate.numerator;
  useMeterLoop({ canvasRef, mediaRef }, {
    lanes,
    isPlaying,
    frameSeconds,
    durationSeconds: totalFrames * frameSeconds,
    thresholdDb,
    themeKey: `${themeId} ${isDark}`,
  });
  // The canvas sits out of the flow, so the pixels it's sized to never feed
  // back into the height of the timeline it fills.
  return (
    <div className="relative size-full">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Volume meter"
        data-testid="volume-meter"
        className="absolute inset-0 size-full"
      />
    </div>
  );
};

export default VolumeMeter;
