import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import firstTapeWait from "./firstTapeWait";
import openFixture from "./openFixture";
import readMediaTime from "./readMediaTime";

const openVideo = async (page: Page) => {
  await openFixture(page, { name: "reverse-420.mp4", width: 1280 });
  await expect(page.getByRole("button", { name: /^Silence 1/ })).toBeVisible();
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  await expect.poll(() => readMediaTime(page)).toBeGreaterThan(5);
};

// The test pattern is bright and colorful, so a drawn picture has pixels
// well above black.
const brightness = (page: Page) => {
  return page.getByTestId("reverse-canvas").evaluate((element) => {
    if (!(element instanceof HTMLCanvasElement)) return 0;
    const context = element.getContext("2d");
    const { width, height } = element;
    if (!context || width === 0) return 0;
    const middle = context.getImageData(width / 2, height / 2, 1, 1).data;
    return (middle[0] ?? 0) + (middle[1] ?? 0) + (middle[2] ?? 0);
  });
};

test("reverse video plays decoded pictures on the canvas", async ({
  page,
}) => {
  await openVideo(page);
  const reverseCanvas = page.getByTestId("reverse-canvas");
  await expect(reverseCanvas).toBeHidden();
  await page.keyboard.press("j");
  await expect(reverseCanvas).toBeVisible({ timeout: 10_000 });
  await expect.poll(() => brightness(page)).toBeGreaterThan(60);
  await page.keyboard.press("k");
  await expect(reverseCanvas).toBeHidden();
});

test("without WebCodecs the element steps backward", async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "VideoDecoder");
  });
  await openVideo(page);
  const start = await readMediaTime(page);
  await page.keyboard.press("j");
  await expect.poll(() => readMediaTime(page)).toBeLessThan(start - 0.3);
  await expect(page.getByTestId("reverse-canvas")).toBeHidden();
  await page.keyboard.press("k");
});

test("a decode that fails falls back to stepping", async ({ page }) => {
  await page.addInitScript(() => {
    VideoDecoder.prototype.flush = () => Promise.reject(new Error("broken"));
  });
  await openVideo(page);
  const start = await readMediaTime(page);
  await page.keyboard.press("j");
  await expect
    .poll(() => readMediaTime(page), firstTapeWait)
    .toBeLessThan(start - 0.3);
  await expect(page.getByTestId("reverse-canvas")).toBeHidden();
  await page.keyboard.press("k");
});
