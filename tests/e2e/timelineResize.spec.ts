import { expect, test } from "@playwright/test";

import type { Locator, Page } from "@playwright/test";

import openFixture from "./openFixture";

const heightOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  return box?.height ?? 0;
};

const parts = (page: Page) => ({
  grip: page.getByRole("separator", { name: "Resize timeline" }),
  timeline: page.getByRole("region", { name: "Timeline" }),
  video: page.getByRole("region", { name: "Video" }),
});

const dragGrip = async (page: Page, distance: number) => {
  const box = await parts(page).grip.boundingBox();
  const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
  const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + distance / 2);
  await page.mouse.move(x, y + distance);
  await page.mouse.up();
};

const widths = [1440, 820, 390];

for (const width of widths) {
  test(`dragging the grip resizes the timeline at ${width} px`, async ({
    page,
  }) => {
    await openFixture(page, { width, height: 844, silenceCount: 3 });
    const { timeline, video } = parts(page);
    const before = await heightOf(timeline);
    const viewerBefore = await heightOf(video);
    await dragGrip(page, -100);
    await expect.poll(() => heightOf(timeline)).toBeCloseTo(before + 100, 0);
    expect(await heightOf(video)).toBeCloseTo(viewerBefore - 100, 0);
  });
}

test("the dragged height survives a reload", async ({ page }) => {
  await openFixture(page, { width: 1440, silenceCount: 3 });
  const { timeline } = parts(page);
  const before = await heightOf(timeline);
  await dragGrip(page, -80);
  await expect.poll(() => heightOf(timeline)).toBeCloseTo(before + 80, 0);
  await openFixture(page, { silenceCount: 3 });
  expect(await heightOf(timeline)).toBeCloseTo(before + 80, 0);
});

test("double-clicking the grip resets the height", async ({ page }) => {
  await openFixture(page, { width: 1440, silenceCount: 3 });
  const { grip, timeline } = parts(page);
  const before = await heightOf(timeline);
  await dragGrip(page, -120);
  await expect.poll(() => heightOf(timeline)).toBeGreaterThan(before + 100);
  await grip.dblclick();
  await expect.poll(() => heightOf(timeline)).toBeCloseTo(before, 0);
});

test("the grip resizes with the arrow keys and Home resets it", async ({
  page,
}) => {
  await openFixture(page, { width: 1440, silenceCount: 3 });
  const { grip, timeline } = parts(page);
  const before = await heightOf(timeline);
  await grip.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => heightOf(timeline)).toBeCloseTo(before + 32, 0);
  await expect(grip).toHaveAttribute("aria-valuenow", /^[1-9]\d?$/);
  await page.keyboard.press("Home");
  await expect.poll(() => heightOf(timeline)).toBeCloseTo(before, 0);
});

test("the viewer and the lanes keep their minimums", async ({ page }) => {
  await openFixture(page, { width: 1440, height: 800, silenceCount: 3 });
  const { timeline, video } = parts(page);
  const before = await heightOf(timeline);
  await dragGrip(page, -2000);
  await expect.poll(() => heightOf(video)).toBeCloseTo(120, 0);
  await dragGrip(page, 2000);
  await expect.poll(() => heightOf(timeline)).toBeCloseTo(before, 0);
  const pageHeight = await page.evaluate(() => {
    return document.documentElement.scrollHeight;
  });
  expect(pageHeight).toBe(800);
});
