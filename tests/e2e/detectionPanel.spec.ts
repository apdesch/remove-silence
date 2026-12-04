import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";


const panel = (page: Page) => page.getByRole("region", { name: "Detection" });

test("detection runs on open and follows the sliders", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.wav", width: 1280 });
  await expect(panel(page).getByText("3 silences found")).toBeVisible();
  const minimum = page.getByLabel("Minimum to strip").first();
  await minimum.fill("60");
  await minimum.press("Enter");
  await expect(panel(page).getByText("2 silences found")).toBeVisible();
});

test("the number box steps, clamps and rejects junk", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.wav", width: 1280 });
  const threshold = page.getByLabel("Threshold").first();
  await expect(threshold).toHaveValue("-40.0");
  await threshold.press("ArrowUp");
  await expect(threshold).toHaveValue("-39.5");
  await threshold.press("Shift+ArrowDown");
  await expect(threshold).toHaveValue("-44.5");
  await threshold.fill("25");
  await threshold.press("Enter");
  await expect(threshold).toHaveValue("0.0");
  await threshold.fill("loud");
  await threshold.blur();
  await expect(threshold).toHaveValue("0.0");
});
