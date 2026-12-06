import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import audioTimecodeSeconds from "./audioTimecodeSeconds";
import jumpSlack from "./jumpSlack";
import openFixture from "./openFixture";
import readMediaTime from "./readMediaTime";
import sampleMediaTimes from "./sampleMediaTimes";


const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

const silences = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Silence \d/ });
};

const clips = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Clip \d/ });
};

const totalTimecode = (page: Page) => {
  return page.getByLabel("Current timecode").locator("xpath=../span");
};


// The fixture ends in a silence, so three silences leave three clips.
const rippleDelete = async (page: Page) => {
  await page.getByRole("button", { name: "Ripple delete" }).click();
  await expect(clips(page)).toHaveCount(3);
};

test("ripple delete shortens the sequence and undo restores", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const before = (await totalTimecode(page).textContent()) ?? "";
  await expect(page.getByText(/^Removes \d+:\d\d of/)).toBeVisible();
  await rippleDelete(page);
  await expect(silences(page)).toHaveCount(0);
  await expect(totalTimecode(page)).not.toHaveText(before);
  await page.getByRole("button", { name: "Leave gaps" }).click();
  await expect(totalTimecode(page)).toHaveText(before);
  await page.getByRole("banner").getByRole("button", { name: "Undo" }).click();
  await expect(silences(page)).toHaveCount(3);
});

test("clips can be deleted after a cut, but not the last", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await rippleDelete(page);
  const deleteClip = page.getByRole("button", { name: /^Delete clip/ });
  await clips(page).nth(1).click();
  await deleteClip.click();
  await expect(clips(page)).toHaveCount(2);
  await clips(page).nth(1).click();
  await deleteClip.click();
  await clips(page).first().click();
  await expect(deleteClip).toBeDisabled();
  await expect(deleteClip).toHaveAccessibleName(
    "Delete clip (a cut keeps at least one clip)",
  );
});

test("playback jumps over removed silence", async ({ page, browserName }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const name = (await silences(page).first().getAttribute("aria-label")) ?? "";
  const [start = "", end = ""] = name.match(/\d+:\d\d:\d\d[:;.]\d\d/g) ?? [];
  await rippleDelete(page);
  await page.getByRole("button", { name: "Play" }).click();
  const samples = await sampleMediaTimes(page);
  const silenceStart = audioTimecodeSeconds(start);
  const silenceEnd = audioTimecodeSeconds(end);
  const inside = samples.filter((time) => {
    return time > silenceStart + jumpSlack(browserName)
      && time < silenceEnd - 0.1;
  });
  expect(samples.at(-1) ?? 0).toBeGreaterThan(silenceEnd);
  expect(inside).toEqual([]);
});

test("play at the end of a cut starts again from the first clip", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await rippleDelete(page);
  const canvas = await timeline(page).locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width - 20, canvas.y + 10);
  const play = page.getByRole("button", { name: "Play" });
  await play.click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(play).toBeVisible();
  await play.click();
  await expect.poll(() => readMediaTime(page)).toBeLessThan(1);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(() => readMediaTime(page)).toBeGreaterThan(0.6);
});

test("a file that is all silence can't be ripple deleted", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const threshold = page.getByLabel("Threshold").first();
  await threshold.fill("0");
  await threshold.press("Enter");
  const nothingLeft = "Removes everything: nothing would be left";
  await expect(page.getByText(nothingLeft)).toBeVisible();
  const ripple = page.getByRole("button", { name: /^Ripple delete/ });
  await expect(ripple).toBeDisabled();
  await expect(ripple).toHaveAccessibleName(
    "Ripple delete (nothing would be left)",
  );
});

test("a click in a gap deselects the clip; the ruler keeps it", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await rippleDelete(page);
  await page.getByRole("button", { name: "Leave gaps" }).click();
  const first = clips(page).first();
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  const canvas = await timeline(page).locator("canvas").first().boundingBox();
  const left = await first.boundingBox();
  const right = await clips(page).nth(1).boundingBox();
  if (!canvas || !left || !right) throw new Error("timeline is not visible");
  await page.mouse.click(right.x - 30, canvas.y + 10);
  await expect(first).toHaveAttribute("aria-pressed", "true");
  const gapX = (left.x + left.width + right.x) / 2;
  await page.mouse.click(gapX, left.y + left.height / 2);
  await expect(first).toHaveAttribute("aria-pressed", "false");
});
