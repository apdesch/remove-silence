import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import firstTapeWait from "./firstTapeWait";
import openFixture from "./openFixture";
import readMediaTime from "./readMediaTime";
import recordTapeMessages from "./recordTapeMessages";

test("J plays backward and K hands back where it stopped", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const timecode = page.getByLabel("Current timecode");
  // WebKit lands the click's seek a moment later; start from where it does.
  await expect(timecode).not.toHaveText("0:00:00.00");
  const start = await readMediaTime(page);
  const startCode = await timecode.textContent();
  await page.keyboard.press("j");
  await expect(timecode).not.toHaveText(startCode ?? "", firstTapeWait);
  // A second of travel, so the tape stops well before where it started.
  await page.waitForTimeout(1000);
  await page.keyboard.press("k");
  await expect.poll(() => readMediaTime(page)).toBeLessThan(start - 0.5);
  const stopped = await readMediaTime(page);
  // A deliberate window: the time must not move after K.
  await page.waitForTimeout(300);
  expect(await readMediaTime(page)).toBe(stopped);
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

test("Play while reversing stops the tape first", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const timecode = page.getByLabel("Current timecode");
  // WebKit lands the click's seek a moment later; start from where it does.
  await expect(timecode).not.toHaveText("0:00:00.00");
  const start = await readMediaTime(page);
  const startCode = await timecode.textContent();
  await page.keyboard.press("j");
  await expect(timecode).not.toHaveText(startCode ?? "", firstTapeWait);
  // A second of travel, so forward play starts well before the start.
  await page.waitForTimeout(1000);
  await page.keyboard.press("l");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  // Forward play picks up from where the tape stopped, before the start.
  await expect.poll(() => readMediaTime(page)).toBeGreaterThan(0);
  expect(await readMediaTime(page)).toBeLessThan(start);
});

test("the timecode and playhead follow the tape while it plays", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const timecode = page.getByLabel("Current timecode");
  const playhead = page.getByTestId("timeline-playhead");
  const readLeft = async () => {
    return playhead.evaluate((element) => element.getBoundingClientRect().x);
  };
  // WebKit lands the click's seek a moment later; start from where it does.
  await expect(timecode).not.toHaveText("0:00:00.00");
  const startCode = await timecode.textContent();
  const startLeft = await readLeft();
  await page.keyboard.press("j");
  await expect(timecode).not.toHaveText(startCode ?? "", firstTapeWait);
  const firstCode = await timecode.textContent();
  await expect(timecode).not.toHaveText(firstCode ?? "");
  expect(await readLeft()).toBeLessThan(startLeft);
  await page.keyboard.press("k");
  // The tape fades out for a moment after K; once settled, the time stays.
  const isSettled = async () => {
    const before = await timecode.textContent();
    await page.waitForTimeout(300);
    return before === (await timecode.textContent());
  };
  await expect.poll(isSettled).toBe(true);
  const stoppedCode = await timecode.textContent();
  // A deliberate window: the timecode must not move once settled.
  await page.waitForTimeout(300);
  await expect(timecode).toHaveText(stoppedCode ?? "");
});

const seekToMiddle = async (page: Page) => {
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.8, canvas.y + 10);
};

test("J again speeds up the reverse, gently", async ({ page }) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await seekToMiddle(page);
  await page.keyboard.press("j");
  // Once the tape has started; presses before that raise its start speed.
  const hasStarted = async () => {
    const messages = await readTapeMessages();
    return messages.some((message) => message.type === "play");
  };
  await expect.poll(hasStarted).toBe(true);
  await page.keyboard.press("j");
  await page.keyboard.press("j");
  const rates = async () => {
    const messages = await readTapeMessages();
    return messages.flatMap((message) => {
      return message.type === "rate" ? [message.rate] : [];
    });
  };
  // As in Resolve: 1.25×, then 1.5×, rather than doubling.
  await expect.poll(rates).toEqual([-1.25, -1.5]);
  await page.keyboard.press("k");
});

test("L again speeds up forward play, K goes back to 1×", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const rate = () => {
    return page.evaluate(() => {
      return document.querySelector("video")?.playbackRate ?? 0;
    });
  };
  await page.keyboard.press("l");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.keyboard.press("l");
  await expect.poll(rate).toBe(1.25);
  // WebKit on Linux resumes by itself when paused mid-way through a speed
  // change, so K waits until the picture moves at the new speed.
  const changed = await readMediaTime(page);
  await expect.poll(() => readMediaTime(page)).toBeGreaterThan(changed);
  await page.keyboard.press("k");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  expect(await rate()).toBe(1);
});

test("the picture steps backward with the tape", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 1280 });
  await expect(page.getByRole("button", { name: /^Silence 1/ })).toBeVisible();
  await seekToMiddle(page);
  const start = await readMediaTime(page);
  await page.keyboard.press("j");
  // Decoded pictures on the canvas when WebCodecs can, else the element
  // steps back (reverseVideo.spec.ts tests each path on its own).
  const canvas = page.getByTestId("reverse-canvas");
  const isGoingBack = async () => {
    if (await canvas.isVisible()) return true;
    return (await readMediaTime(page)) < start - 0.3;
  };
  await expect.poll(isGoingBack).toBe(true);
  await page.keyboard.press("k");
});

test("J skips silences with Skip silences on", async ({ page }) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const secondSound = page.getByRole("button", { name: /^Sound 2/ });
  const box = await secondSound.boundingBox();
  if (!box) throw new Error("sound is not visible");
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  // A little way into the second sound, so J soon reaches a silence.
  await page.mouse.click(box.x + 12, canvas.y + 10);
  await page.keyboard.press("j");
  const reversePlays = async () => {
    const messages = await readTapeMessages();
    return messages.filter((message) => {
      return message.type === "play" && (message.rate ?? 0) < 0;
    }).length;
  };
  // The first play starts J; the next is the jump over the removed silence.
  await expect.poll(reversePlays, { timeout: 5000 }).toBeGreaterThan(1);
  await page.keyboard.press("k");
});

test("seeking while J plays stops the tape there", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await seekToMiddle(page);
  const timecode = page.getByLabel("Current timecode");
  const before = (await timecode.textContent()) ?? "";
  await page.keyboard.press("j");
  await expect(timecode).not.toHaveText(before);
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.2, canvas.y + 10);
  await expect.poll(() => readMediaTime(page)).toBeLessThan(3);
  const landed = await readMediaTime(page);
  // A deliberate window: the playhead must stay where it landed.
  await page.waitForTimeout(400);
  expect(await readMediaTime(page)).toBe(landed);
});

test("a zoomed timeline follows the playhead back during J", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  for (let press = 0; press < 3; press += 1) await zoomIn.click();
  const playhead = page.getByTestId("timeline-playhead");
  const scroller = playhead.locator(
    "xpath=ancestor::*[@data-timeline-scroller]",
  );
  await scroller.evaluate((element) => {
    element.scrollTo({ left: element.scrollWidth / 2 });
  });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.3, canvas.y + 10);
  const scrolled = () => scroller.evaluate((element) => element.scrollLeft);
  const start = await scrolled();
  await page.keyboard.press("j");
  await expect.poll(scrolled, { timeout: 5000 }).toBeLessThan(start - 20);
  await page.keyboard.press("k");
});

test("J tapped quickly before the tape starts still speeds up", async ({
  page,
}) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await seekToMiddle(page);
  await page.keyboard.press("j");
  await page.keyboard.press("j");
  await page.keyboard.press("j");
  const finalRate = async () => {
    const messages = await readTapeMessages();
    const rates = messages.flatMap((message) => {
      const isRate = message.type === "play" || message.type === "rate";
      return isRate ? [message.rate] : [];
    });
    return rates.at(-1);
  };
  await expect.poll(finalRate).toBe(-1.5);
  await page.keyboard.press("k");
});

test("Shift+L and Shift+J shuttle at half speed", async ({ page }) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const rate = () => {
    return page.evaluate(() => {
      return document.querySelector("video")?.playbackRate ?? 0;
    });
  };
  await page.keyboard.press("Shift+L");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(rate).toBe(0.5);
  await page.keyboard.press("Shift+J");
  const reverseRates = async () => {
    const messages = await readTapeMessages();
    return messages.flatMap((message) => {
      const isReverse = message.type === "play" && (message.rate ?? 0) < 0;
      return isReverse ? [message.rate] : [];
    });
  };
  await expect.poll(reverseRates, firstTapeWait).toEqual([-0.5]);
  await page.keyboard.press("k");
});

test("a late play event from before J doesn't stop the tape", async ({
  page,
}) => {
  const readTapeMessages = await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const timecode = page.getByLabel("Current timecode");
  await expect(timecode).not.toHaveText("0:00:00.00");
  const startCode = await timecode.textContent();
  await page.keyboard.press("j");
  await expect(timecode).not.toHaveText(startCode ?? "", firstTapeWait);
  // What a busy browser delivers after L then J: the play event from L,
  // arriving once J has paused the element.
  await page.locator("video").dispatchEvent("play");
  // A deliberate window: a stale event would stop the tape within it.
  await page.waitForTimeout(500);
  const types = (await readTapeMessages()).map((message) => message.type);
  expect(types).not.toContain("stop");
  await page.keyboard.press("k");
});
