import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

const sections = ["Viewer", "Detection", "Timeline"];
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

for (const size of [desktop, phone]) {
  test(`before a file, ${size.width}px shows only the upload panel`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto("/");
    await expect(page.getByRole("heading", {
      name: "Find and remove silences in audio and video",
    })).toBeVisible();
    await expect(page.getByText("Drop an audio or video file")).toBeVisible();
    // Before a file is open the header names no file at all.
    await expect(page.getByText("No file open")).toHaveCount(0);
    const editor = /^(Video|Detection|Timeline)$/;
    await expect(page.getByRole("region", { name: editor })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /detection settings$/ }))
      .toHaveCount(0);
    const fileButtons = /^(Undo|Redo|Export)$/;
    await expect(page.getByRole("button", { name: fileButtons }))
      .toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Switch to/ }))
      .toBeVisible();
  });
}

test("a file opens every section at once", async ({ page }) => {
  await openFixture(page, { width: desktop.width });
  for (const name of sections) await expect(region(page, name)).toBeVisible();
  await expect(page.getByRole("heading", {
    name: "Find and remove silences in audio and video",
  })).toHaveCount(0);
});

test("puts detection beside the video on wide screens", async ({ page }) => {
  await openFixture(page, { width: desktop.width });
  // Measure once the stage has settled: the waveform is drawn.
  const stage = page.getByRole("slider", { name: "Playhead position" });
  await expect(stage).toBeVisible();
  const video = await boxOf(page, "Viewer");
  const detection = await boxOf(page, "Detection");
  const timeline = await boxOf(page, "Timeline");
  expect(detection.x).toBeGreaterThan(video.x + video.width - 1);
  expect(timeline.y).toBeGreaterThan(video.y + video.height - 1);
  expect(timeline.width).toBeGreaterThan(video.width);
});

test("a phone stacks video and timeline, Detection closed", async ({
  page,
}) => {
  await openFixture(page, { width: phone.width });
  const stage = page.getByRole("slider", { name: "Playhead position" });
  await expect(stage).toBeVisible();
  await expect(region(page, "Detection")).toBeHidden();
  const video = await boxOf(page, "Viewer");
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

test("a drag across the interface selects nothing", async ({ page }) => {
  await openFixture(page, { width: desktop.width });
  // From the timeline up across the viewer and panels: none of it is text
  // anyone copies, unlike the file name.
  const box = await region(page, "Timeline").boundingBox();
  if (!box) throw new Error("the timeline is not visible");
  await page.mouse.move(box.x + 20, box.y + box.height - 10);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 20, 80, { steps: 10 });
  await page.mouse.up();
  const selected = await page.evaluate(() => String(window.getSelection()));
  expect(selected).toBe("");
  const fileName = page.locator("header").getByText(/\.(mp4|wav)$/);
  const fileNameSelect = await fileName.evaluate((element) => {
    return getComputedStyle(element).userSelect;
  });
  expect(fileNameSelect).toBe("text");
});
