import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

const detection = (page: Page) => {
  return page.getByRole("region", { name: "Detection" });
};

const setThreshold = async (page: Page, value: string) => {
  const threshold = detection(page).getByLabel("Threshold").first();
  await threshold.fill(value);
  await threshold.press("Enter");
};

const saveAs = async (page: Page, name: string) => {
  await detection(page).getByRole("button", { name: "Save as…" }).click();
  await detection(page).getByLabel("Preset name").fill(name);
  await page.keyboard.press("Enter");
};

test("a preset saves the settings and recalls them after a reload", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const preset = detection(page).getByLabel("Preset", { exact: true });
  await expect(preset.locator("option:checked")).toHaveText("Default");
  await setThreshold(page, "-35");
  await expect(preset.locator("option:checked")).toHaveText("Custom");
  await saveAs(page, "Tight");
  await expect(preset.locator("option:checked")).toHaveText("Tight");
  await page.reload();
  await openFixture(page, { width: 1280 });
  const reloaded = detection(page).getByLabel("Preset", { exact: true });
  await reloaded.selectOption({ label: "Tight" });
  const threshold = detection(page).getByLabel("Threshold").first();
  await expect(threshold).toHaveValue("-35.0");
  await reloaded.selectOption({ label: "Default" });
  await expect(threshold).toHaveValue("-40.0");
});

test("saving under a used name asks first, and delete asks too", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await setThreshold(page, "-35");
  await saveAs(page, "Mine");
  await setThreshold(page, "-30");
  await saveAs(page, "Mine");
  const alert = detection(page).getByRole("alert");
  await expect(alert).toHaveText(/Replace “Mine”\?/);
  await alert.getByRole("button", { name: "Replace" }).click();
  const preset = detection(page).getByLabel("Preset", { exact: true });
  await expect(preset.locator("option:checked")).toHaveText("Mine");
  await detection(page).getByRole("button", { name: "Delete preset Mine" })
    .click();
  await detection(page).getByRole("alert")
    .getByRole("button", { name: "Delete" }).click();
  await expect(preset.locator("option")).not.toContainText(["Mine"]);
  await expect(preset.locator("option:checked")).toHaveText("Custom");
});

test("the preset row fits the panel on a phone", async ({ page }) => {
  await openFixture(page, { width: 375, height: 760 });
  await page.getByRole("button", { name: /detection settings$/ }).click();
  await detection(page).getByRole("button", { name: "Save as…" }).click();
  await expect(detection(page).getByLabel("Preset name")).toBeVisible();
  const overflow = await detection(page).evaluate((element) => {
    return element.scrollWidth - element.clientWidth;
  });
  expect(overflow).toBe(0);
});
