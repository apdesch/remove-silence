import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

const meter = (page: Page) => page.getByTestId("volume-meter");

// How much of the left bar is lit: the summed opacity of its column, since
// the unlit zones are drawn at 13%. A tone fills far more than a silence.
const litAmount = (page: Page) => {
  return meter(page).evaluate((element) => {
    if (!(element instanceof HTMLCanvasElement)) return 0;
    const context = element.getContext("2d");
    const ratio = element.width / element.clientWidth;
    const x = Math.round(36 * ratio);
    const top = Math.round(24 * ratio);
    const height = element.height - top - Math.round(18 * ratio);
    const image = context?.getImageData(x, top, 1, height);
    const pixels = Array.from(image?.data ?? []);
    return pixels.reduce((sum, value, index) => {
      return index % 4 === 3 ? sum + value : sum;
    }, 0);
  });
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
    expect(box?.width).toBeCloseTo(83, 0);
  });

  test("reads the tone louder than the silence", async ({ page }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await page.keyboard.press("Home");
    await expect.poll(() => litAmount(page)).toBeGreaterThan(0);
    const tone = await litAmount(page);
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => litAmount(page)).toBeLessThan(tone / 2);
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
  test.skip(({ isMobile }) => !isMobile, "only phones have the drawer");

  test("a toggle opens the meter over the picture", async ({ page }) => {
    await openFixture(page, { silenceCount: 3 });
    await expect(meter(page)).toHaveCount(0);
    const toggle = page.getByRole("button", { name: "Show volume meter" });
    await toggle.click();
    await expect(page.getByTestId("meter-drawer")).toBeVisible();
    await expect(meter(page)).toBeVisible();
    const hide = page.getByRole("button", { name: "Hide volume meter" });
    await expect(hide).toHaveAttribute("aria-pressed", "true");
    await hide.click();
    await expect(meter(page)).toHaveCount(0);
  });
});
