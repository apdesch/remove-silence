import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

const meter = (page: Page) => page.getByTestId("volume-meter");

// How much of a bar is lit, read down the column at x (CSS pixels): the
// summed opacity, since the unlit zones are drawn at 13%. A tone fills far
// more than a silence. The bars span 32 to 44 px and 60 to 72 px.
const leftBar = 38;
const rightBar = 66;

const litAmount = (page: Page, barX: number) => {
  return meter(page).evaluate((element, centerX) => {
    if (!(element instanceof HTMLCanvasElement)) return 0;
    const context = element.getContext("2d");
    const ratio = element.width / element.clientWidth;
    const x = Math.round(centerX * ratio);
    const top = Math.round(24 * ratio);
    const height = element.height - top - Math.round(18 * ratio);
    const image = context?.getImageData(x, top, 1, height);
    const pixels = Array.from(image?.data ?? []);
    return pixels.reduce((sum, value, index) => {
      return index % 4 === 3 ? sum + value : sum;
    }, 0);
  }, barX);
};

const openSettings = async (page: Page) => {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
};

test.describe("on a desktop", () => {
  test.skip(({ isMobile }) => isMobile, "phones open it as a drawer");

  test("shows stereo levels at the timeline's edge", async ({ page }) => {
    await openFixture(page, {
      name: "tone-silence-stereo.wav",
      width: 1280,
      silenceCount: 3,
    });
    const timeline = page.getByRole("region", { name: "Timeline" });
    await expect(timeline.getByTestId("volume-meter")).toBeVisible();
    const box = await meter(page).boundingBox();
    expect(box?.width).toBeCloseTo(84, 0);
  });

  test("a mono tone lights both bars, louder than the silence", async ({
    page,
  }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await page.keyboard.press("Home");
    await expect.poll(() => litAmount(page, leftBar)).toBeGreaterThan(0);
    const tone = await litAmount(page, leftBar);
    expect(await litAmount(page, rightBar)).toBe(tone);
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => litAmount(page, leftBar)).toBeLessThan(tone / 2);
  });

  test("the setting hides it, and a reload keeps it hidden", async ({
    page,
  }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await openSettings(page);
    const item = page.getByRole("menuitemcheckbox", { name: "Volume meter" });
    await expect(item).toBeChecked();
    await item.click();
    await page.keyboard.press("Escape");
    await expect(meter(page)).toHaveCount(0);
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await expect(meter(page)).toHaveCount(0);
  });
});

test.describe("on a phone", () => {
  test.skip(({ isMobile }) => !isMobile, "only phones get the slim meter");

  test("shows a slimmer meter at the timeline's edge", async ({ page }) => {
    await openFixture(page, { silenceCount: 3 });
    const timeline = page.getByRole("region", { name: "Timeline" });
    await expect(timeline.getByTestId("volume-meter")).toBeVisible();
    const box = await meter(page).boundingBox();
    expect(box?.width).toBeCloseTo(60, 0);
  });
});
