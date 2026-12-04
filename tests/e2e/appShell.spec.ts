import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

const sections = ["Video", "Detection", "Timeline"];
const desktop = { width: 1280, height: 800 };
const phone = { width: 375, height: 800 };

const region = (page: Page, name: string) => {
  return page.getByRole("region", { name });
};

const boxOf = async (page: Page, name: string) => {
  const box = await region(page, name).boundingBox();
  if (!box) throw new Error(`${name} is not visible`);
  return box;
};

test("shows every section with its default state", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/");
  for (const name of sections) await expect(region(page, name)).toBeVisible();
  await expect(page.getByText("No file open")).toBeVisible();
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Export" })).toBeDisabled();
});

test("puts detection beside the video on wide screens", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/");
  const video = await boxOf(page, "Video");
  const detection = await boxOf(page, "Detection");
  const timeline = await boxOf(page, "Timeline");
  expect(detection.x).toBeGreaterThan(video.x + video.width - 1);
  expect(timeline.y).toBeGreaterThan(video.y + video.height - 1);
  expect(timeline.width).toBeGreaterThan(video.width);
});

test("a phone stacks video and timeline, Detection closed", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await page.goto("/");
  await expect(region(page, "Detection")).toBeHidden();
  const video = await boxOf(page, "Video");
  const timeline = await boxOf(page, "Timeline");
  expect(timeline.y).toBeGreaterThan(video.y + video.height - 1);
});

test("the header toggle flips between light and dark", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: "Switch to light" }).click();
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
});
