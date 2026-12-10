import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";
import type { TapeMessage } from "./recordTapeMessages";

import openFixture from "./openFixture";
import recordTapeMessages from "./recordTapeMessages";

const dragRuler = async (page: Page, from: number, to: number) => {
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  const y = canvas.y + 10;
  await page.mouse.move(canvas.x + canvas.width * from, y);
  await page.mouse.down();
  // Past the 3 px threshold, so the drag (and the tape) starts.
  await page.mouse.move(canvas.x + canvas.width * from + 4, y);
  // The first drag opens the audio and loads the scrub audio.
  await page.waitForTimeout(1500);
  // About a second of movement.
  for (let step = 1; step <= 30; step += 1) {
    const x = from + ((to - from) * step) / 30;
    await page.mouse.move(canvas.x + canvas.width * x, y);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(300);
  await page.mouse.up();
};

type ReadMessages = () => Promise<TapeMessage[]>;

const ofType = async (readMessages: ReadMessages, type: string) => {
  const messages = await readMessages();
  return messages.filter((message) => message.type === type);
};

const chaseTargets = async (readMessages: ReadMessages) => {
  const chases = await ofType(readMessages, "chase");
  return chases.map((message) => message.target ?? Number.NaN);
};

const isSorted = (values: readonly number[], direction: number) => {
  return values.every((value, index) => {
    const before = values[index - 1] ?? value;
    return (value - before) * direction >= 0;
  });
};

test("dragging plays one tape that chases the pointer", async ({ page }) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await dragRuler(page, 0.3, 0.6);
  const chaseCount = async () => (await chaseTargets(readTapeMessages)).length;
  await expect.poll(chaseCount).toBeGreaterThan(10);
  const plays = await ofType(readTapeMessages, "play");
  expect(plays).toEqual([
    {
      type: "play",
      rate: 0,
      target: undefined,
      isTapePitch: false,
      position: expect.any(Number),
    },
  ]);
  expect(isSorted(await chaseTargets(readTapeMessages), 1)).toBe(true);
  const loads = await ofType(readTapeMessages, "load");
  // Each chunk is fetched once; the drag stays within a few of them.
  expect(loads.length).toBeLessThan(12);
  expect(await ofType(readTapeMessages, "stop")).toHaveLength(1);
});

test("dragging backward chases the pointer backward", async ({ page }) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await dragRuler(page, 0.6, 0.3);
  const chaseCount = async () => (await chaseTargets(readTapeMessages)).length;
  await expect.poll(chaseCount).toBeGreaterThan(10);
  expect(isSorted(await chaseTargets(readTapeMessages), -1)).toBe(true);
});

test("a click on the ruler moves the playhead and plays nothing", async ({
  page,
}) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  const current = page.getByLabel("Current timecode");
  const before = await current.textContent();
  for (const share of [0.3, 0.4, 0.5]) {
    await page.mouse.click(canvas.x + canvas.width * share, canvas.y + 10);
    await page.waitForTimeout(300);
  }
  await expect(current).not.toHaveText(before ?? "");
  const types = (await readTapeMessages()).map((message) => message.type);
  expect(types).not.toContain("play");
});

test("with Scrub audio off, a drag plays nothing", async ({ page }) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const scrubAudio = page.getByRole("menuitemcheckbox", {
    name: "Scrub audio",
  });
  await expect(scrubAudio).toHaveAttribute("aria-checked", "true");
  await scrubAudio.click();
  await page.keyboard.press("Escape");
  await dragRuler(page, 0.3, 0.6);
  const types = (await readTapeMessages()).map((message) => message.type);
  expect(types).not.toContain("play");
});

test("with Tape-style pitch on, the scrub tape plays like tape", async ({
  page,
}) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("menuitemcheckbox", { name: /Tape-style pitch/ }).click();
  await page.keyboard.press("Escape");
  await dragRuler(page, 0.3, 0.6);
  const plays = await ofType(readTapeMessages, "play");
  expect(plays.map((message) => message.isTapePitch)).toEqual([true]);
});
