import { describe, expect, it } from "vitest";

import type { TapeRequest, TapeState } from "@/lib/tape/handleTapeMessage";

import advanceTape from "@/lib/tape/advanceTape";
import chasePointer from "@/lib/tape/chasePointer";
import handleTapeMessage from "@/lib/tape/handleTapeMessage";
import initialTapeState from "@/lib/tape/initialTapeState";

const tape = {
  ...initialTapeState,
  isPlaying: true,
  gain: 1,
  position: 48_000,
  totalSamples: 480_000,
};

// A glide that has already reached its target.
const resting = (to: number) => ({
  from: to,
  to,
  length: 0.01,
  age: 1,
});

const block = 128 / 48_000;

describe("chasePointer", () => {
  it("leaves a tape that isn't scrubbing alone", () => {
    const playing = { ...tape, rate: 2, targetRate: 2 };
    expect(chasePointer(playing, block)).toBe(playing);
  });

  it("closes the gap in 15 ms: 360 samples ahead is half speed", () => {
    const chased = chasePointer({ ...tape, chase: resting(48_360) }, block);
    expect(chased.rate).toBe(0.5);
    expect(chased.targetRate).toBe(0.5);
  });

  it("with Tape-style pitch, eases its aim and leaves the rate alone", () => {
    // The pointer has just moved (its glide is under way, at no speed of
    // its own): the aim closes 9,600 samples in 200 ms, 1×, and one block
    // moves a 100 ms easing 2.6% of the way there.
    const pitched = {
      ...tape,
      isTapePitch: true,
      rate: 0.2,
      targetRate: 0.2,
    };
    const moving = {
      from: 57_600,
      to: 57_600,
      length: 0.02,
      age: 0,
    };
    const chased = chasePointer({ ...pitched, chase: moving }, block);
    const share = 1 - Math.exp(-block / 0.1);
    expect(chased.rate).toBe(0.2);
    expect(chased.targetRate).toBeCloseTo(0.2 + (1 - 0.2) * share, 10);
  });

  it("with Tape-style pitch, fades out and moves to a still pointer", () => {
    // Still for 40 ms past its glide: the sound stops with the hand.
    const pitched = {
      ...tape,
      isTapePitch: true,
      rate: 1,
      targetRate: 1,
    };
    const still = {
      from: 50_000,
      to: 50_000,
      length: 0.02,
      age: 0.07,
    };
    const chased = chasePointer({ ...pitched, chase: still }, block);
    expect(chased.isStopping).toBe(true);
    expect(chased.jump).toEqual({ position: 50_000, rate: 0 });
  });

  it("with Tape-style pitch, stops once it's slow and on the pointer", () => {
    const creeping = { ...tape, isTapePitch: true, rate: 0.004 };
    const moving = {
      from: 48_010,
      to: 48_010,
      length: 0.02,
      age: 0,
    };
    const chased = chasePointer({ ...creeping, chase: moving }, block);
    expect(chased.rate).toBe(0);
    expect(chased.targetRate).toBe(0);
  });

  it("goes backward toward a pointer behind it", () => {
    const chased = chasePointer({ ...tape, chase: resting(47_280) }, block);
    expect(chased.rate).toBe(-1);
  });

  it("stands still on the pointer", () => {
    const chased = chasePointer({ ...tape, chase: resting(48_000) }, block);
    expect(chased.rate).toBe(0);
  });

  it("moves at the glide's speed while it lasts", () => {
    // 288 samples (one pixel at 6 ms) over 0.1 s is 0.06×.
    const glide = {
      from: 48_000,
      to: 48_288,
      length: 0.1,
      age: 0,
    };
    const chased = chasePointer({ ...tape, chase: glide }, block);
    expect(chased.rate).toBeCloseTo(0.06);
    expect(chased.chase?.age).toBeCloseTo(block);
  });

  it("goes no faster than 16×", () => {
    const ahead = chasePointer({ ...tape, chase: resting(90_000) }, block);
    const behind = chasePointer({ ...tape, chase: resting(10_000) }, block);
    expect(ahead.rate).toBe(16);
    expect(behind.rate).toBe(-16);
  });

  it("jumps to 15 ms short of a pointer more than 1 s away", () => {
    const chased = chasePointer({ ...tape, chase: resting(240_000) }, block);
    expect(chased.isStopping).toBe(true);
    expect(chased.jump).toEqual({ position: 239_280, rate: 0 });
  });

  it("lands short on the near side going backward", () => {
    const far = { ...tape, position: 300_000, chase: resting(0) };
    expect(chasePointer(far, block).jump).toEqual({ position: 720, rate: 0 });
  });

  it("chases instead of jumping again while a fade is under way", () => {
    const fading = { ...tape, isStopping: true, chase: resting(240_000) };
    const chased = chasePointer(fading, block);
    expect(chased.jump).toBeNull();
    expect(chased.rate).toBe(16);
  });

  // A real mouse moves in whole pixels at uneven times; with Tape-style
  // pitch each surge in speed is a surge in pitch, which once smeared the
  // voice into noise (REVERSE_PLAYBACK §14). A hand at a steady 1.6×, one
  // pixel 449 samples, events every 6 to 20 ms from a seeded sequence.
  it("with Tape-style pitch, holds a steady hand's speed within 3%", () => {
    const rates = dragSteadily(1.6).slice(375);
    const average = rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
    const squares = rates.map((rate) => (rate - average) ** 2);
    const spread = Math.sqrt(squares.reduce((sum, value) => sum + value, 0));
    expect(average).toBeCloseTo(1.6, 1);
    expect(spread / Math.sqrt(rates.length) / average).toBeLessThan(0.03);
  });
});

const pixelSamples = 449;

const nextSeed = (seed: number) => (seed * 16_807) % 2_147_483_647;

const stepBlock = (state: TapeState) => {
  const chased = chasePointer(state, block);
  return advanceTape(chased, 128, 48_000).state;
};

const sendTarget = (state: TapeState, target: number) => {
  return handleTapeMessage(state, { type: "chase", target }).state;
};

// Two seconds of dragging; returns the rate after each 128-sample block.
const dragSteadily = (speed: number) => {
  const started: TapeRequest = {
    type: "play",
    position: 96_000,
    rate: 0,
    totalSamples: 480_000,
    isTapePitch: true,
  };
  let state = handleTapeMessage(initialTapeState, started).state;
  let seed = 11;
  let nextEvent = 0;
  let lastTarget = -1;
  const rates: number[] = [];
  for (let index = 0; index < 750; index += 1) {
    const seconds = index * block;
    if (seconds >= nextEvent) {
      seed = nextSeed(seed);
      nextEvent = seconds + 0.006 + (seed / 2_147_483_647) * 0.014;
      const pixels = Math.round((speed * seconds * 48_000) / pixelSamples);
      const target = 96_000 + pixels * pixelSamples;
      if (target !== lastTarget) state = sendTarget(state, target);
      lastTarget = target;
    }
    state = stepBlock(state);
    rates.push(state.rate);
  }
  return rates;
};

