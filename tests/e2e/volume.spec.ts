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

// The speaker button opens the slider, its level and the mute.
const openVolume = async (page: Page) => {
  await page.getByRole("button", { name: "Volume" }).click();
  return page.getByRole("dialog");
};

const volumeSlider = async (page: Page) => {
  const popover = await openVolume(page);
  return popover.getByRole("slider", { name: "Volume" });
};

const isMuted = async (page: Page) => (await readMedia(page))?.muted;

test("the volume slider sets playback volume and is remembered", async ({
  page,
}) => {
  // Tablet width or wider: a phone shows no volume control.
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  const slider = await volumeSlider(page);
  await slider.fill("40");
  await expect(page.getByRole("dialog").getByText("40%")).toBeVisible();
  await expect.poll(async () => (await readMedia(page))?.volume).toBe(0.4);
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  await expect.poll(async () => (await readMedia(page))?.volume).toBe(0.4);
});

test("the popover's mute and the M key mute playback", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  const popover = await openVolume(page);
  const mute = popover.getByRole("button", { name: "Mute" });
  await expect(mute).toHaveAttribute("aria-pressed", "false");
  await mute.click();
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => isMuted(page)).toBe(true);
  const speaker = page.getByRole("button", { name: "Volume" });
  await expect(speaker.locator(".lucide-volume-x")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.keyboard.press("m");
  await expect.poll(() => isMuted(page)).toBe(false);
  await expect(speaker.locator(".lucide-volume-x")).toHaveCount(0);
});

test("mute isn't remembered across a reload", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  await (await openVolume(page)).getByRole("button", { name: "Mute" }).click();
  await expect.poll(() => isMuted(page)).toBe(true);
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  const popover = await openVolume(page);
  const mute = popover.getByRole("button", { name: "Mute" });
  await expect(mute).toHaveAttribute("aria-pressed", "false");
});

test("a phone shows no volume control; M still mutes", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 390 });
  await expect(page.getByRole("button", { name: "Volume" })).toBeHidden();
  await page.keyboard.press("m");
  await expect.poll(() => isMuted(page)).toBe(true);
});

test("the mute shows pressed when the volume is at 0", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 900 });
  const slider = await volumeSlider(page);
  const mute = page.getByRole("dialog").getByRole("button", { name: "Mute" });
  await expect(mute.locator(".lucide-volume-x")).toHaveCount(0);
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
  const mute = page.getByRole("dialog").getByRole("button", { name: "Mute" });
  await mute.click();
  await expect.poll(async () => (await readMedia(page))?.volume).toBe(0.25);
  await expect.poll(() => isMuted(page)).toBe(false);
});
