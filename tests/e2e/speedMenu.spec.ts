import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

const mediaRate = (page: Page) => {
  return page.locator("video, audio").first().evaluate((element) => {
    return element instanceof HTMLMediaElement ? element.playbackRate : 0;
  });
};

const chooseSpeed = async (page: Page, label: string) => {
  await page.getByRole("button", { name: /^Speed,/ }).click();
  await page.getByRole("menuitemradio", { name: label }).click();
};

test("the speed menu sets the playback speed", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4" });
  const trigger = page.getByRole("button", { name: /^Speed,/ });
  await expect(trigger).toHaveText("1×");
  await chooseSpeed(page, "1.5×");
  await expect(trigger).toHaveText("1.5×");
  await expect.poll(() => mediaRate(page)).toBe(1.5);
});

test("the chosen speed is remembered", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4" });
  await chooseSpeed(page, "0.75×");
  await openFixture(page, { name: "tone-silence.mp4" });
  const trigger = page.getByRole("button", { name: /^Speed,/ });
  await expect(trigger).toHaveText("0.75×");
  await expect.poll(() => mediaRate(page)).toBe(0.75);
});

test("L starts from the chosen speed and K goes back to it", async ({
  page,
}) => {
  await openFixture(page, { name: "tone-silence.mp4" });
  await chooseSpeed(page, "0.5×");
  await page.keyboard.press("l");
  await expect.poll(() => mediaRate(page)).toBe(0.5);
  await page.keyboard.press("l");
  await expect.poll(() => mediaRate(page)).toBe(1);
  await page.keyboard.press("k");
  await expect.poll(() => mediaRate(page)).toBe(0.5);
});
