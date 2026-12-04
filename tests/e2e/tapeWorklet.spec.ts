import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

// The real worklet, rendered offline over a known ramp at rate -1: its
// output must be the ramp reversed, sample for sample.
test("the tape worklet plays a ramp backward exactly", async ({ page }) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const length = 9600;
    const context = new OfflineAudioContext(2, 4800, 48_000);
    await context.audioWorklet.addModule("/worklets/tape.js");
    const node = new AudioWorkletNode(context, "tape", {
      numberOfInputs: 0,
      outputChannelCount: [2],
    });
    node.connect(context.destination);
    const left = Float32Array.from({ length }, (_, index) => index / length);
    const right = left.map((value) => -value);
    // Both load and the drop below answer "held"; the second answer means
    // play, sent in between, has been handled too.
    const settled = new Promise((resolve) => {
      let answers = 0;
      node.port.onmessage = (event) => {
        if (event.data.type === "held") answers += 1;
        if (answers === 2) resolve(null);
      };
    });
    node.port.postMessage({ type: "load", chunk: { start: 0, left, right } });
    node.port.postMessage({
      type: "play",
      position: 9000,
      rate: -1,
      totalSamples: length,
      isTapePitch: false,
    });
    // Answered after play, so playback is set up before rendering starts.
    node.port.postMessage({ type: "drop", starts: [] });
    await settled;
    const rendered = await context.startRendering();
    const out = rendered.getChannelData(0);
    const outRight = rendered.getChannelData(1);
    const errors: number[] = [];
    for (let index = 300; index < 4000; index += 1) {
      const expected = (9000 - index) / length;
      errors.push(Math.abs((out[index] ?? 0) - expected));
      errors.push(Math.abs((outRight[index] ?? 0) + expected));
    }
    return { worst: Math.max(...errors), start: out[0] };
  });
  expect(result.start).toBe(0);
  expect(result.worst).toBeLessThan(1e-6);
});

// A 440 Hz tone played backward at 2×: normal pitch keeps 440 Hz, and
// Tape-style pitch doubles it, like tape run fast.
const measurePitch = async (
  page: Page,
  isTapePitch: boolean,
) => {
  await page.goto("/");
  return page.evaluate(async (tapePitch) => {
    const length = 96_000;
    const context = new OfflineAudioContext(2, 24_000, 48_000);
    await context.audioWorklet.addModule("/worklets/tape.js");
    const node = new AudioWorkletNode(context, "tape", {
      numberOfInputs: 0,
      outputChannelCount: [2],
    });
    node.connect(context.destination);
    const left = Float32Array.from({ length }, (_, index) => {
      return Math.sin((2 * Math.PI * 440 * index) / 48_000);
    });
    const settled = new Promise((resolve) => {
      let answers = 0;
      node.port.onmessage = (event) => {
        if (event.data.type === "held") answers += 1;
        if (answers === 2) resolve(null);
      };
    });
    node.port.postMessage({
      type: "load",
      chunk: { start: 0, left, right: left },
    });
    node.port.postMessage({
      type: "play",
      position: 90_000,
      rate: -2,
      totalSamples: length,
      isTapePitch: tapePitch,
    });
    node.port.postMessage({ type: "drop", starts: [] });
    await settled;
    const out = (await context.startRendering()).getChannelData(0);
    // Zero crossings over the last 0.4 s, past the fade-in.
    let crossings = 0;
    for (let index = 4800; index < out.length; index += 1) {
      const before = out[index - 1] ?? 0;
      const now = out[index] ?? 0;
      if ((before < 0 && now >= 0) || (before >= 0 && now < 0)) crossings += 1;

    }
    return crossings / 2 / ((out.length - 4800) / 48_000);
  }, isTapePitch);
};

test("faster reverse keeps the pitch; Tape-style pitch raises it", async ({
  page,
}) => {
  const normal = await measurePitch(page, false);
  expect(Math.abs(normal - 440)).toBeLessThan(25);
  const tape = await measurePitch(page, true);
  expect(Math.abs(tape - 880)).toBeLessThan(25);
});
