import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";


const toggleFor = (page: Page) => {
  return page.getByRole("button", { name: /detection settings$/ });
};

test("large screens collapse the Detection column", async ({ page }) => {
  await openFixture(page, { width: 1280, height: 900 });
  const detection = page.getByRole("region", { name: "Detection" });
  const video = page.getByRole("region", { name: "Viewer" });
  await expect(detection).toBeVisible();
  const before = await video.boundingBox();
  await toggleFor(page).click();
  await expect(detection).toBeHidden();
  await expect(toggleFor(page)).toHaveAttribute("aria-expanded", "false");
  const after = await video.boundingBox();
  expect(after?.width ?? 0).toBeGreaterThan(before?.width ?? 0);
});

for (const width of [375, 800]) {
  test(`at ${width}px Detection opens over the viewer`, async ({ page }) => {
    await openFixture(page, { width, height: 900 });
    // Measure once the stage has settled: the waveform is drawn.
    const stage = page.getByRole("slider", { name: "Playhead position" });
    await expect(stage).toBeVisible();
    const detection = page.getByRole("region", { name: "Detection" });
    const video = page.getByRole("region", { name: "Viewer" });
    await expect(detection).toBeHidden();
    const before = await video.boundingBox();
    await toggleFor(page).click();
    await expect(toggleFor(page)).toHaveAttribute("aria-expanded", "true");
    await expect(detection.getByLabel("Threshold").first()).toBeVisible();
    expect(await video.boundingBox()).toEqual(before);
    const timeline = page.getByRole("region", { name: "Timeline" });
    await expect(timeline.getByRole("button", { name: /^Silence 1/ }))
      .toBeInViewport();
    await toggleFor(page).click();
    await expect(detection).toBeHidden();
  });
}

test("the detection toggle looks pressed while the panel shows", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, height: 900 });
  const toggle = toggleFor(page);
  const background = () => {
    return toggle.evaluate((button) => {
      return getComputedStyle(button).backgroundColor;
    });
  };
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const shown = await background();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await page.mouse.move(0, 0);
  await expect.poll(background).not.toBe(shown);
});

// The panel scrolls inside its padding: text never meets the visible
// border, it disappears at an invisible edge 16 px in from it.
test("a short window scrolls the panel inside its padding", async ({
  page,
}) => {
  await openFixture(page, {
    width: 1280,
    height: 560,
    silenceCount: 3,
  });
  const detection = page.getByRole("region", { name: "Detection" });
  const insets = await detection.evaluate((panel) => {
    const area = panel.querySelector(":scope > div");
    const outer = panel.getBoundingClientRect();
    const inner = area?.getBoundingClientRect();
    const scrolls = (area?.scrollHeight ?? 0) > (area?.clientHeight ?? 0);
    return {
      top: (inner?.top ?? 0) - outer.top,
      bottom: outer.bottom - (inner?.bottom ?? 0),
      scrolls,
    };
  });
  expect(insets.scrolls).toBe(true);
  expect(insets.top).toBeGreaterThanOrEqual(16);
  expect(insets.bottom).toBeGreaterThanOrEqual(16);
});
