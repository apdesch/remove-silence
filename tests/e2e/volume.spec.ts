import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

const readMedia = (page: Page) => {
  return page.locator("video").first().evaluate((element) => {
    if (!(element instanceof HTMLMediaElement)) return null;
    return { volume: element.volume, muted: element.muted };
  });
};

// WebKit's Linux build plays media through GStreamer, which applies volume
// and mute out of order; Safari uses Apple's player, so it's checked there.
test.skip(
  ({ browserName }) => browserName === "webkit",
  "GStreamer's volume and mute aren't Safari's",
);

const isTouch = () => test.info().project.use.isMobile === true;

const volumeSlider = async (page: Page) => {
  if (!isTouch()) return page.getByRole("slider", { name: "Volume" });
  await page.getByRole("button", { name: "Volume" }).click();
  return page.getByRole("dialog").getByRole("slider", { name: "Volume" });
};

test("the volume slider sets playback volume and is remembered", async ({
  page,
}) => {
  // Tablet width or wider: a phone shows no volume control.
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  const slider = await volumeSlider(page);
  await slider.fill("40");
  await expect.poll(async () => (await readMedia(page))?.volume).toBe(0.4);
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  await expect.poll(async () => (await readMedia(page))?.volume).toBe(0.4);
});

test("the track's speaker and the M key mute playback", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4" });
  const mute = page.getByRole("button", { name: "Mute track" });
  await expect(mute).toHaveAttribute("aria-pressed", "false");
  await mute.click();
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await readMedia(page))?.muted).toBe(true);
  await page.keyboard.press("m");
  await expect(mute).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await readMedia(page))?.muted).toBe(false);
});

test("mute isn't remembered across a reload", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4" });
  await page.getByRole("button", { name: "Mute track" }).click();
  await openFixture(page, { name: "tone-silence.mp4" });
  const mute = page.getByRole("button", { name: "Mute track" });
  await expect(mute).toHaveAttribute("aria-pressed", "false");
});

test("a phone shows no volume control; mute is on the track", async ({
  page,
}) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 390 });
  await expect(page.getByRole("slider", { name: "Volume" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Volume" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Mute track" })).toBeVisible();
});

test("the speaker shows muted when the volume is at 0", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  const mute = page.getByRole("button", { name: "Mute track" });
  await expect(mute.locator(".lucide-volume-x")).toHaveCount(0);
  const slider = await volumeSlider(page);
  await slider.fill("0");
  await expect(mute.locator(".lucide-volume-x")).toHaveCount(1);
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  // Pressing it at 0 turns the volume back up instead of muting.
  await mute.click();
  await expect(mute).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await readMedia(page))?.volume).toBe(1);
});

test("unmuting from 0 goes back to where the drag started", async ({
  page,
}) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  const slider = await volumeSlider(page);
  await slider.fill("25");
  // A new drag starts here (focus marks its start, as a press does).
  await slider.blur();
  await slider.fill("0");
  const mute = page.getByRole("button", { name: "Mute track" });
  await mute.click();
  await expect.poll(async () => (await readMedia(page))?.volume).toBe(0.25);
  await expect.poll(async () => (await readMedia(page))?.muted).toBe(false);
});
