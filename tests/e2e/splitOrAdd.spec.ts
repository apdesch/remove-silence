import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";
import waitForSeek from "./waitForSeek";

const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

const silences = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Silence \d/ });
};

const selected = (page: Page) => {
  return timeline(page).locator("[aria-pressed='true'][aria-label^='Silence']");
};

// The fixture's silences sit near 2.0–3.4 s, 6.5–6.8 s and 9.2 s to the end,
// so whole second 3 lands inside the first and 5 on sound.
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

// A split shows as two silences whose edges touch, with no gap or overlap.
const expectTouching = async (page: Page, left: number) => {
  const first = await silences(page).nth(left).boundingBox();
  const second = await silences(page).nth(left + 1).boundingBox();
  const end = (first?.x ?? 0) + (first?.width ?? 0);
  expect(Math.abs(end - (second?.x ?? 0))).toBeLessThan(0.5);
};

test("B splits a silence and selects the half after the split", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await goToSecond(page, 3);
  await expect(page.getByRole("button", { name: "Split region" }))
    .toBeVisible();
  await page.keyboard.press("b");
  await expect(silences(page)).toHaveCount(4);
  await expectTouching(page, 0);
  await expect(selected(page)).toHaveAccessibleName(/^Silence 2, \S*03\.00/);
  await page.getByRole("banner").getByRole("button", { name: "Undo" }).click();
  await expect(silences(page)).toHaveCount(3);
});

test("B on a split joins the halves again", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await goToSecond(page, 3);
  await page.keyboard.press("b");
  await expect(silences(page)).toHaveCount(4);
  await page.keyboard.press("b");
  await expect(silences(page)).toHaveCount(3);
  await expect(selected(page)).toHaveAccessibleName(/^Silence 1,/);
});

test("B over sound adds half a second of silence", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await goToSecond(page, 5);
  await expect(page.getByRole("button", { name: "Add silent region" }))
    .toBeVisible();
  await page.keyboard.press("b");
  await expect(silences(page)).toHaveCount(4);
  await expect(silences(page).nth(1)).toHaveAccessibleName(
    /^Silence 2, 0:00:05\.00 to 0:00:05\.50/,
  );
});

test("an added silence stays when a slider changes", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await goToSecond(page, 5);
  await page.keyboard.press("b");
  await expect(silences(page)).toHaveCount(4);
  const threshold = page.getByLabel("Threshold").first();
  await threshold.fill("-45");
  await threshold.press("Enter");
  const added = timeline(page).getByRole("button", {
    name: /^Silence \d+, 0:00:05\.00 to 0:00:05\.50/,
  });
  await expect(added).toHaveCount(1);
});

test("clicking a sound selects it and moves the playhead there", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const sound = timeline(page).getByRole("button", { name: /^Sound 2,/ });
  const box = await sound.boundingBox();
  if (!box) throw new Error("sound is not visible");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  const timecode = page.getByLabel("Current timecode");
  await expect(timecode).not.toHaveText("0:00:00.00");
  await expect(page.getByRole("button", { name: "Add silent region" }))
    .toBeEnabled();
});

test("zoomed in, the playhead sits on the split", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await goToSecond(page, 3);
  await page.keyboard.press("b");
  await expect(silences(page)).toHaveCount(4);
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  for (let step = 0; step < 6; step += 1) await zoomIn.click();
  const playhead = await page.getByTestId("timeline-playhead").boundingBox();
  // The half after the split stays selected, so it's drawn when zoomed in.
  const right = await selected(page).boundingBox();
  const center = (playhead?.x ?? 0) + (playhead?.width ?? 0) / 2;
  // Whole-pixel placement can move the line by up to a pixel; a frame at
  // this zoom is many pixels wide.
  expect(Math.abs(center - (right?.x ?? 0))).toBeLessThanOrEqual(1);
});
