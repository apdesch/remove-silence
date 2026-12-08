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
  // The first drag opens the audio and loads the scrub audio.
  await page.waitForTimeout(1500);
  // About a second of movement, so several snippets play.
  for (let step = 1; step <= 30; step += 1) {
    const x = from + ((to - from) * step) / 30;
    await page.mouse.move(canvas.x + canvas.width * x, y);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(300);
  await page.mouse.up();
};

type ReadMessages = () => Promise<TapeMessage[]>;

const plays = async (readMessages: ReadMessages) => {
  const messages = await readMessages();
  return messages.filter((message) => message.type === "play");
};

test("dragging scrubs in normal-speed snippets, as in Resolve", async ({
  page,
}) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await dragRuler(page, 0.3, 0.6);
  const playCount = async () => (await plays(readTapeMessages)).length;
  await expect.poll(playCount).toBeGreaterThan(2);
  const forward = await plays(readTapeMessages);
  expect(forward.every((message) => message.rate === 1)).toBe(true);
  const loads = (await readTapeMessages()).filter((message) => {
    return message.type === "load";
  });
  // Each chunk is fetched once; the drag stays within a few of them.
  expect(loads.length).toBeLessThan(12);
  const types = (await readTapeMessages()).map((message) => message.type);
  expect(types).not.toContain("rate");
});

test("dragging backward plays the snippets reversed", async ({ page }) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await dragRuler(page, 0.6, 0.3);
  await expect.poll(async () => {
    return (await plays(readTapeMessages)).map((message) => message.rate);
  }).toContain(-1);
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
