import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

// Phones only: larger screens keep the Export dropdown (exportMenu.spec.ts).
test.skip(({ isMobile }) => !isMobile);

const openSheet = async (page: Page) => {
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Export" })).toBeVisible();
  // Not by name: on its inner page the sheet is "Export to editor".
  return page.getByRole("dialog");
};

test("a video file's formats export from the sheet", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4" });
  const sheet = await openSheet(page);
  await expect(sheet.getByRole("heading", { name: "Export video" }))
    .toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(0);
  const downloading = page.waitForEvent("download");
  await sheet.getByRole("button", { name: /^WAV/ }).click();
  expect((await downloading).suggestedFilename()).toBe("tone-silence-cut.wav");
  await expect(page.getByRole("dialog", { name: "Export" })).toHaveCount(0);
});

test("Export to editor opens in place, with the frame rate for audio", async ({
  page,
}) => {
  await openFixture(page, { silenceCount: 3 });
  const sheet = await openSheet(page);
  await expect(sheet.getByRole("heading", { name: "Export video" }))
    .toHaveCount(0);
  await sheet.getByRole("button", { name: "Export to editor" }).click();
  const resolve = sheet.getByRole("button", { name: "DaVinci Resolve" });
  const box = await resolve.boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
  await expect(sheet.getByRole("radiogroup", { name: "Frame rate" }))
    .toBeVisible();
  const downloading = page.waitForEvent("download");
  await resolve.click();
  const fileName = (await downloading).suggestedFilename();
  expect(fileName).toBe("tone-silence-cut.fcpxml");
});

test("the inner page goes back to the formats", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  const sheet = await openSheet(page);
  await sheet.getByRole("button", { name: "Export to editor" }).click();
  await sheet.getByRole("button", { name: "Export to editor" }).click();
  await expect(sheet.getByRole("heading", { name: "Export audio" }))
    .toBeVisible();
});
