import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

const hasPageScroll = (page: Page) => {
  return page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
};

// The whole job on a phone, by touch: open, review, cut, export, undo.
test.describe("on a phone", () => {
  test.skip(({ isMobile }) => !isMobile);

  test("open, step, add, export and undo by touch", async ({ page }) => {
    await openFixture(page, { silenceCount: 3 });
    expect(await hasPageScroll(page)).toBe(false);
    await page.getByRole("button", { name: "Next silence" }).tap();
    const current = page.getByLabel("Current timecode");
    // The fixture's tone stops dead at 2 s; the 80 Hz filter's click after
    // it holds the first 10 ms window (DECISIONS #128), then the post-tail.
    await expect(current).toHaveText("0:00:02.06");
    await page.getByRole("button", { name: "Show detection settings" }).tap();
    const threshold = page.getByRole("slider", { name: "Threshold" });
    await expect(threshold).toBeVisible();
    await page.getByRole("button", { name: "Hide detection settings" }).tap();
    await expect(threshold).toBeHidden();
    // The stepper parks on a silence's first frame, where nothing splits; a
    // tap on a sound moves the playhead there, and the tool adds a silence.
    await timeline(page).getByRole("button", { name: /^Sound 2,/ }).tap();
    await page.getByRole("button", { name: "Add silent region" }).tap();
    const silences = timeline(page).getByRole("button", { name: /^Silence/ });
    await expect(silences).toHaveCount(4);
    await page.getByRole("button", { name: "Export", exact: true }).tap();
    const download = page.waitForEvent("download");
    const sheet = page.getByRole("dialog", { name: "Export" });
    await sheet.getByRole("button", { name: /^WAV/ }).tap();
    expect((await download).suggestedFilename()).toBe("tone-silence-cut.wav");
    await page.getByRole("button", { name: "Undo" }).tap();
    await expect(silences).toHaveCount(3);
    expect(await hasPageScroll(page)).toBe(false);
  });
});
