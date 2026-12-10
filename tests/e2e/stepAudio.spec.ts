import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";
import type { TapeMessage } from "./recordTapeMessages";

import firstTapeWait from "./firstTapeWait";
import openFixture from "./openFixture";
import recordTapeMessages from "./recordTapeMessages";

type ReadMessages = () => Promise<TapeMessage[]>;

const readPlays = async (readMessages: ReadMessages) => {
  const messages = await readMessages();
  return messages.flatMap(({ type, rate, position, end }) => {
    return type === "play" ? [{ rate, position, end }] : [];
  });
};

// The first step only fetches the sound, if that takes longer than a step
// waits; stepping there and back again leaves the playhead at the start.
const warmUp = async (page: Page, readMessages: ReadMessages) => {
  await expect(async () => {
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    expect(await readPlays(readMessages)).not.toEqual([]);
  }).toPass({ ...firstTapeWait, intervals: [400] });
  await page.waitForTimeout(300);
  return (await readPlays(readMessages)).length;
};

test("a frame step plays exactly its frame, both ways", async ({ page }) => {
  const readMessages = await recordTapeMessages(page);
  await openFixture(page, {
    name: "tone-silence.mp4",
    width: 1280,
    silenceCount: 2,
  });
  const count = await warmUp(page, readMessages);
  const plays = async () => (await readPlays(readMessages)).slice(count);
  // 25 fps at 48 kHz: 1,920 samples a frame.
  const steps: [string, number][] = [
    ["ArrowRight", 1],
    ["ArrowRight", 2],
    ["ArrowLeft", 1],
    ["Shift+ArrowRight", 26],
  ];
  for (const [index, [key, frame]] of steps.entries()) {
    await page.keyboard.press(key);
    const position = frame * 1920;
    const step = { rate: 1, position, end: position + 1920 };
    await expect.poll(async () => (await plays()).at(index)).toEqual(step);
  }
  expect(await plays()).toHaveLength(4);
});

test("an audio file's step plays 40 ms", async ({ page }) => {
  const readMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await warmUp(page, readMessages);
  await page.keyboard.press("ArrowRight");
  const last = async () => (await readPlays(readMessages)).at(-1);
  const step = { rate: 1, position: 480, end: 2400 };
  await expect.poll(last).toEqual(step);
});

test("with Scrub audio off, steps are silent", async ({ page }) => {
  const readMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "Scrub audio" }).click();
  await page.keyboard.press("Escape");
  for (let index = 0; index < 3; index += 1) {
    await page.keyboard.press("ArrowRight");
    // A deliberate window: a step's sound would start within it.
    await page.waitForTimeout(400);
  }
  await expect(page.getByLabel("Current timecode")).toHaveText("0:00:00.03");
  expect(await readPlays(readMessages)).toEqual([]);
});
