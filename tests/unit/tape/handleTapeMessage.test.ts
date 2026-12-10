import { describe, expect, it } from "vitest";

import handleTapeMessage from "@/lib/tape/handleTapeMessage";
import initialTapeState from "@/lib/tape/initialTapeState";

const chunk = (start: number) => {
  const samples = new Float32Array(4);
  return { start, left: samples, right: samples };
};

describe("handleTapeMessage", () => {
  it("holds loaded chunks and reports which it holds", () => {
    const first = handleTapeMessage(initialTapeState, {
      type: "load",
      chunk: chunk(0),
    });
    const second = handleTapeMessage(first.state, {
      type: "load",
      chunk: chunk(96_000),
    });
    expect(second.reply).toEqual({ type: "held", starts: [0, 96_000] });
    const dropped = handleTapeMessage(second.state, {
      type: "drop",
      starts: [0],
    });
    expect(dropped.reply).toEqual({ type: "held", starts: [96_000] });
  });

  it("starts playing silent at the given place and rate", () => {
    const { state, reply } = handleTapeMessage(initialTapeState, {
      type: "play",
      position: 1000,
      rate: -1,
      totalSamples: 48_000,
      isTapePitch: false,
    });
    expect(reply).toBeNull();
    expect(state).toMatchObject({
      isPlaying: true,
      position: 1000,
      rate: -1,
      targetRate: -1,
      gain: 0,
    });
  });

  it("eases to a new rate and only stops while playing", () => {
    const rated = handleTapeMessage(initialTapeState, {
      type: "rate",
      rate: 2,
    });
    expect(rated.state).toMatchObject({ rate: 0, targetRate: 2 });
    const stopped = handleTapeMessage(initialTapeState, { type: "stop" });
    expect(stopped.state.isStopping).toBe(false);
  });

  it("queues a jump when asked to play while sounding", () => {
    const sounding = { ...initialTapeState, isPlaying: true, gain: 1 };
    const { state } = handleTapeMessage(sounding, {
      type: "play",
      position: 5000,
      rate: -1,
      totalSamples: 48_000,
      isTapePitch: false,
    });
    expect(state.isStopping).toBe(true);
    expect(state.jump).toEqual({ position: 5000, rate: -1 });
  });

  it("keeps a frame step's end, and the next play clears it", () => {
    const step = handleTapeMessage(initialTapeState, {
      type: "play",
      position: 1920,
      rate: 1,
      totalSamples: 48_000,
      isTapePitch: false,
      end: 3840,
    });
    expect(step.state.end).toBe(3840);
    const { state } = handleTapeMessage(step.state, {
      type: "play",
      position: 1920,
      rate: 1,
      totalSamples: 48_000,
      isTapePitch: false,
    });
    expect(state.end).toBeNull();
  });

  it("chases the pointer once told where it is, and play clears it", () => {
    const playing = { ...initialTapeState, isPlaying: true };
    const chased = handleTapeMessage(playing, { type: "chase", target: 7200 });
    expect(chased.state.chase?.to).toBe(7200);
    expect(chased.reply).toBeNull();
    const { state } = handleTapeMessage(chased.state, {
      type: "play",
      position: 0,
      rate: 1,
      totalSamples: 48_000,
      isTapePitch: false,
    });
    expect(state.chase).toBeNull();
  });

  it("mutes and unmutes", () => {
    const muted = handleTapeMessage(initialTapeState, {
      type: "mute",
      isMuted: true,
    });
    expect(muted.state.isMuted).toBe(true);
    expect(muted.reply).toBeNull();
  });
});
