import { expect, test, type Page } from "@playwright/test";
import audioTimecodeSeconds from "./audioTimecodeSeconds";
import openFixture from "./openFixture";
import readMediaTime from "./readMediaTime";

test("J plays backwards and K hands back where it stopped", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const start = await readMediaTime(page);
  await page.keyboard.press("j");
  await page.waitForTimeout(1500);
  await page.keyboard.press("k");
  await expect.poll(() => readMediaTime(page)).toBeLessThan(start - 0.5);
  const stopped = await readMediaTime(page);
  await page.waitForTimeout(300);
  expect(await readMediaTime(page)).toBe(stopped);
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

test("Play while reversing stops the tape first", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const start = await readMediaTime(page);
  await page.keyboard.press("j");
  await page.waitForTimeout(1200);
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
  const canvas = await timeline.locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const timecode = page.getByLabel("Current timecode");
  const playhead = page.getByTestId("timeline-playhead");
  const readLeft = async () => {
    return playhead.evaluate((element) => element.getBoundingClientRect().x);
  };
  const startCode = await timecode.textContent();
  const startLeft = await readLeft();
  await page.keyboard.press("j");
  await expect(timecode).not.toHaveText(startCode ?? "");
  const firstCode = await timecode.textContent();
  await expect(timecode).not.toHaveText(firstCode ?? "");
  expect(await readLeft()).toBeLessThan(startLeft);
  await page.keyboard.press("k");
  // The tape fades out for a moment after K; once settled, the time stays.
  const isSettled = async () => {
    const before = await timecode.textContent();
    await page.waitForTimeout(150);
    return before === (await timecode.textContent());
  };
  await expect.poll(isSettled).toBe(true);
  const stoppedCode = await timecode.textContent();
  await page.waitForTimeout(300);
  await expect(timecode).toHaveText(stoppedCode ?? "");
});

const seekToMiddle = async (page: Page) => {
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.8, canvas.y + 10);
};

test("J again speeds up the reverse, gently", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await seekToMiddle(page);
  const timecode = page.getByLabel("Current timecode");
  const seconds = async () => {
    return audioTimecodeSeconds((await timecode.textContent()) ?? "");
  };
  const travel = async () => {
    const from = await seconds();
    await page.waitForTimeout(500);
    return from - (await seconds());
  };
  const before = (await timecode.textContent()) ?? "";
  await page.keyboard.press("j");
  await expect(timecode).not.toHaveText(before);
  await page.waitForTimeout(200);
  const single = await travel();
  await page.keyboard.press("j");
  await page.waitForTimeout(200);
  const faster = await travel();
  await page.keyboard.press("k");
  expect(single).toBeGreaterThan(0.3);
  // The second press is 1.25×, as in Resolve.
  expect(faster).toBeGreaterThan(single * 1.12);
  expect(faster).toBeLessThan(single * 1.45);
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
  await page.keyboard.press("k");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  expect(await rate()).toBe(1);
});

test("the picture steps backwards with the tape", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 1280 });
  await expect(page.getByRole("button", { name: /^Silence 1/ })).toBeVisible();
  await seekToMiddle(page);
  const start = await readMediaTime(page);
  await page.keyboard.press("j");
  await expect.poll(() => readMediaTime(page)).toBeLessThan(start - 0.3);
  await page.keyboard.press("k");
});
