import { describe, expect, it } from "vitest";
import padTwo from "@/lib/padTwo";
import type { FrameRate } from "@/lib/timecode/frameRate";
import { framesToTimecode, timecodeToFrames } from "@/lib/timecode/smpte";

type Clock = {
  hours: number;
  minutes: number;
  seconds: number;
  frames: number;
};
type Walk = Readonly<{
  rate: FrameRate;
  timebase: number;
  droppedPerMinute: number;
  framesPerDay: number;
}>;

const midnight: Clock = {
  hours: 0,
  minutes: 0,
  seconds: 0,
  frames: 0
};

const formatClock = (clock: Clock, separator: string) => {
  const { hours, minutes, seconds, frames } = clock;
  const time = `${padTwo(hours)}:${padTwo(minutes)}:${padTwo(seconds)}`;
  return `${time}${separator}${padTwo(frames)}`;
};

const advanceClock = (clock: Clock, walk: Walk): Clock => {
  const { frames, seconds } = clock;
  if (frames + 1 < walk.timebase) {
    return {
      ...clock,
      frames: frames + 1
    };
  }
  if (seconds + 1 < 60) {
    return {
      ...clock,
      seconds: seconds + 1,
      frames: 0
    };
  }
  const totalMinutes = clock.hours * 60 + clock.minutes + 1;
  const keepsAllLabels = totalMinutes % 10 === 0;
  return {
    hours: Math.floor(totalMinutes / 60) % 24,
    minutes: totalMinutes % 60,
    seconds: 0,
    frames: keepsAllLabels ? 0 : walk.droppedPerMinute
  };
};

const findFirstMismatch = (walk: Walk) => {
  const { rate, framesPerDay } = walk;
  const isDropFrame = walk.droppedPerMinute > 0;
  const separator = isDropFrame ? ";" : ":";
  const options = { dropFrame: isDropFrame };
  // eslint-disable-next-line functional/no-let -- a mutable clock avoids millions of allocations
  let clock = midnight;
  // eslint-disable-next-line functional/no-loop-statements, functional/no-let -- every frame
  for (let frameIndex = 0; frameIndex < framesPerDay; frameIndex += 1) {
    const expected = formatClock(clock, separator);
    const actual = framesToTimecode(frameIndex, rate, options);
    if (actual !== expected) {
      return {
        frameIndex,
        expected,
        actual
      };
    }
    const parsed = timecodeToFrames(expected, rate);
    if (parsed !== frameIndex) {
      return {
        frameIndex,
        expected,
        parsed
      };
    }
    clock = advanceClock(clock, walk);
  }
  const expected = formatClock(midnight, separator);
  const actual = framesToTimecode(framesPerDay, rate, options);
  if (actual === expected) return null;
  return {
    frameIndex: framesPerDay,
    expected,
    actual
  };
};

const ntsc = (frames: number) => {
  return {
    numerator: frames * 1000,
    denominator: 1001
  };
};

describe("every frame of a 24-hour day matches a literal clock walk", () => {
  it("29.97 drop-frame (2,589,408 frames per day)", () => {
    const walk = {
      rate: ntsc(30),
      timebase: 30,
      droppedPerMinute: 2,
      framesPerDay: 2_589_408
    };
    expect(findFirstMismatch(walk)).toBeNull();
  });

  it("59.94 drop-frame (5,178,816 frames per day)", () => {
    const walk = {
      rate: ntsc(60),
      timebase: 60,
      droppedPerMinute: 4,
      framesPerDay: 5_178_816
    };
    expect(findFirstMismatch(walk)).toBeNull();
  });

  it("23.976 non-drop-frame (2,073,600 frames per day)", () => {
    const walk = {
      rate: ntsc(24),
      timebase: 24,
      droppedPerMinute: 0,
      framesPerDay: 2_073_600
    };
    expect(findFirstMismatch(walk)).toBeNull();
  });

  it("25 non-drop-frame (2,160,000 frames per day)", () => {
    const walk = {
      rate: {
        numerator: 25,
        denominator: 1
      },
      timebase: 25,
      droppedPerMinute: 0,
      framesPerDay: 2_160_000
    };
    expect(findFirstMismatch(walk)).toBeNull();
  });
}, 120_000);
