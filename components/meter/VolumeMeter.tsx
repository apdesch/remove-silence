"use client";

import { useContext, useRef } from "react";

import type { FC, RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

import MuteContext from "@/components/player/MuteContext";
import ScrubAudioContext from "@/components/player/tape/ScrubAudioContext";
import useScreenSize from "@/components/shell/useScreenSize";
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

const regularClassName = "relative h-full w-[84px]";
const compactClassName = "relative h-full w-[60px]";
const notScrubbing = () => false;
const canvasClassName = "absolute inset-0 size-full";
// Muted, it keeps measuring the file but reads as off (DECISIONS #127).
const mutedCanvasClassName = `${canvasClassName} opacity-40`;

// The file's own level at the playhead, L and R bars, drawn on a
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
  const isCompact = useScreenSize() === "phone";
  const scrub = useContext(ScrubAudioContext);
  const isMuted = useContext(MuteContext)?.isMuted ?? false;
  const frameSeconds = rate.denominator / rate.numerator;
  useMeterLoop({ canvasRef, mediaRef }, {
    lanes,
    isPlaying,
    frameSeconds,
    durationSeconds: totalFrames * frameSeconds,
    thresholdDb,
    isCompact,
    isScrubbing: scrub?.isScrubbing ?? notScrubbing,
    isStepping: scrub?.isStepping ?? notScrubbing,
    themeKey: `${themeId} ${isDark}`,
  });
  // The canvas sits out of the flow, so the pixels it's sized to never feed
  // back into the height of the timeline it fills.
  return (
    <div className={isCompact ? compactClassName : regularClassName}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Volume meter"
        data-testid="volume-meter"
        className={isMuted ? mutedCanvasClassName : canvasClassName}
      />
    </div>
  );
};

export default VolumeMeter;
