import { describe, expect, it } from "vitest";
import padTwo from "@/lib/padTwo";
import type { FrameRate } from "@/lib/timecode/frameRate";
import { framesToTimecode, timecodeToFrames } from "@/lib/timecode/smpte";

type Clock = { hours: number; minutes: number; seconds: number; frames: number };

const formatClock = ({ hours, minutes, seconds, frames }: Clock, separator: string) =>
  `${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}${separator}${padTwo(frames)}`;

const advanceClock = (clock: Clock, timebase: number, droppedPerMinute: number): Clock => {
  if (clock.frames + 1 < timebase) return { ...clock, frames: clock.frames + 1 };
  if (clock.seconds + 1 < 60) return { ...clock, seconds: clock.seconds + 1, frames: 0 };
  const totalMinutes = clock.hours * 60 + clock.minutes + 1;
  const keepsAllLabels = totalMinutes % 10 === 0;
  return {
    hours: Math.floor(totalMinutes / 60) % 24,
    minutes: totalMinutes % 60,
    seconds: 0,
    frames: keepsAllLabels ? 0 : droppedPerMinute,
  };
};

const findFirstMismatch = (rate: FrameRate, timebase: number, droppedPerMinute: number, framesPerDay: number) => {
  const separator = droppedPerMinute > 0 ? ";" : ":";
  const options = { dropFrame: droppedPerMinute > 0 };
  // eslint-disable-next-line functional/no-let -- walking millions of frames; a mutable clock avoids millions of allocations
  let clock: Clock = { hours: 0, minutes: 0, seconds: 0, frames: 0 };
  // eslint-disable-next-line functional/no-loop-statements, functional/no-let -- exhaustive walk over every frame of a day
  for (let frameIndex = 0; frameIndex < framesPerDay; frameIndex += 1) {
    const expected = formatClock(clock, separator);
    const actual = framesToTimecode(frameIndex, rate, options);
    if (actual !== expected) return { frameIndex, expected, actual };
    if (timecodeToFrames(expected, rate) !== frameIndex) return { frameIndex, expected, actual: "parse mismatch" };
    clock = advanceClock(clock, timebase, droppedPerMinute);
  }
  const wrapsToMidnight = framesToTimecode(framesPerDay, rate, options) === formatClock({ hours: 0, minutes: 0, seconds: 0, frames: 0 }, separator);
  return wrapsToMidnight ? null : { frameIndex: framesPerDay, expected: "wrap to midnight", actual: "no wrap" };
};

describe("every frame of a 24-hour day matches a literal clock walk", () => {
  it("29.97 drop-frame (2,589,408 frames per day)", () => {
    expect(findFirstMismatch({ numerator: 30000, denominator: 1001 }, 30, 2, 2_589_408)).toBeNull();
  });

  it("59.94 drop-frame (5,178,816 frames per day)", () => {
    expect(findFirstMismatch({ numerator: 60000, denominator: 1001 }, 60, 4, 5_178_816)).toBeNull();
  });

  it("23.976 non-drop-frame (2,073,600 frames per day)", () => {
    expect(findFirstMismatch({ numerator: 24000, denominator: 1001 }, 24, 0, 2_073_600)).toBeNull();
  });

  it("25 non-drop-frame (2,160,000 frames per day)", () => {
    expect(findFirstMismatch({ numerator: 25, denominator: 1 }, 25, 0, 2_160_000)).toBeNull();
  });
}, 120_000);
