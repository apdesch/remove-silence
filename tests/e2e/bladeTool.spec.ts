import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";
import waitForSeek from "./waitForSeek";

const clips = (page: Page) => {
  return page.getByRole("button", { name: /^Clip \d+,/ });
};

const silences = (page: Page) => {
  return page.getByRole("button", { name: /^Silence \d/ });
};

// The fixture's silences sit near 2.0–3.4 s, 6.5–6.8 s and 9.2 s to the end,
// so whole seconds from the start land inside clips.
const goToSecond = async (page: Page, seconds: number) => {
  await page.keyboard.press("Home");
  await waitForSeek(page);
  for (let step = 0; step < seconds; step += 1) {
    await page.keyboard.press("Shift+ArrowRight");
    await waitForSeek(page);
  }
  const timecode = page.getByLabel("Current timecode");
  await expect(timecode).toHaveText(`0:00:0${seconds}.00`);
};

// A split shows as two clips whose edges touch, with no gap or overlap.
const expectTouching = async (page: Page, left: number) => {
  const first = await clips(page).nth(left).boundingBox();
  const second = await clips(page).nth(left + 1).boundingBox();
  const end = (first?.x ?? 0) + (first?.width ?? 0);
  expect(Math.abs(end - (second?.x ?? 0))).toBeLessThan(0.5);
};

test("B splits a clip so one piece deletes on its own", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await expect(clips(page)).toHaveCount(3);
  await goToSecond(page, 5);
  await page.keyboard.press("b");
  await expect(clips(page)).toHaveCount(4);
  await expectTouching(page, 1);
  await clips(page).nth(2).click();
  await page.getByRole("button", { name: "Delete clip" }).click();
  // The piece after the split joins the silence that follows it, which now
  // starts at the split; the piece before stays a clip.
  await expect(clips(page)).toHaveCount(3);
  await expect(silences(page).nth(1)).toHaveAccessibleName(/^Silence 2, \S*05/);
  await page.getByRole("banner").getByRole("button", { name: "Undo" }).click();
  await expect(clips(page)).toHaveCount(4);
  await expectTouching(page, 1);
});

test("B on a split joins the pieces again", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await goToSecond(page, 5);
  await page.keyboard.press("b");
  await expect(clips(page)).toHaveCount(4);
  await page.keyboard.press("b");
  await expect(clips(page)).toHaveCount(3);
});

test("B inside a silence does nothing", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await goToSecond(page, 3);
  await page.keyboard.press("b");
  await expect(clips(page)).toHaveCount(3);
});

test("the blade button splits a clip after a cut", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.keyboard.press("Shift+Delete");
  await expect(silences(page)).toHaveCount(0);
  await expect(clips(page)).toHaveCount(3);
  await goToSecond(page, 1);
  await page.getByRole("button", { name: "Split clip" }).click();
  await expect(clips(page)).toHaveCount(4);
  await expectTouching(page, 0);
  await page.getByRole("banner").getByRole("button", { name: "Undo" }).click();
  await expect(clips(page)).toHaveCount(3);
});

test("zoomed in, the playhead sits on the split", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await goToSecond(page, 5);
  await page.keyboard.press("b");
  await expect(clips(page)).toHaveCount(4);
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  for (let step = 0; step < 6; step += 1) await zoomIn.click();
  const playhead = await page.getByTestId("timeline-playhead").boundingBox();
  const piece = page.getByRole("button", { name: /^Clip 3,/ });
  const right = await piece.boundingBox();
  const center = (playhead?.x ?? 0) + (playhead?.width ?? 0) / 2;
  // Whole-pixel placement can move the line by up to a pixel; a frame at
  // this zoom is many pixels wide.
  expect(Math.abs(center - (right?.x ?? 0))).toBeLessThanOrEqual(1);
});
