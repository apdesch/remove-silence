import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import expectNoBrokenValues from "./expectNoBrokenValues";
import makeWav from "./makeWav";

const open = async (page: Page, name: string, isSilent: boolean) => {
  const seconds = name === "tiny.wav" ? 0.01 : 3;
  // Wide enough to show the total length and the Detection panel's notes.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const file = makeWav({ name, seconds, isSilent });
  await page.getByLabel("Choose file").setInputFiles(file);
  await expect(page.getByRole("banner").getByText(name)).toBeVisible();
};

const silences = (page: Page) => {
  return page.getByRole("button", { name: /^Silence \d/ });
};

const rippleDelete = (page: Page) => {
  return page.getByRole("button", { name: "Ripple delete" });
};

test("a file shorter than one frame shows its defaults", async ({ page }) => {
  await open(page, "tiny.wav", false);
  await expect(page.getByText("/ 0:00:00.01")).toBeVisible();
  await expect(page.getByText("No silence found.")).toBeVisible();
  await expect(silences(page)).toHaveCount(0);
  await expect(rippleDelete(page)).toBeDisabled();
  await expectNoBrokenValues(page);
});

test("a file with no pauses says no silence was found", async ({ page }) => {
  await open(page, "tone.wav", false);
  await expect(page.getByText("No silence found.")).toBeVisible();
  await expect(page.getByText("Removes nothing")).toBeVisible();
  // An export would hand back the file unchanged.
  const exportName = { name: "Export", exact: true };
  await expect(page.getByRole("button", exportName)).toBeDisabled();
  await expect(page.getByTitle("No silence to remove")).toBeVisible();
  await expect(silences(page)).toHaveCount(0);
  await expect(rippleDelete(page)).toBeDisabled();
  await expectNoBrokenValues(page);
});

test("an all-silent file says nothing would be left", async ({ page }) => {
  await open(page, "silent.wav", true);
  await expect(page.getByText("No speech found.")).toBeVisible();
  await expect(
    page.getByText("Removes everything: nothing would be left"),
  ).toBeVisible();
  await expect(silences(page)).toHaveCount(1);
  await expect(rippleDelete(page)).toBeDisabled();
  await expectNoBrokenValues(page);
});

test("Export is disabled when nothing would be left or removed", async ({
  page,
}) => {
  await open(page, "silent.wav", true);
  const exportButton = page.getByRole("button", { name: "Export" });
  await expect(exportButton).toBeDisabled();
  const reason = page.getByTitle("Nothing would be left to export");
  await expect(reason).toBeVisible();
  await page.keyboard.press("Control+e");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.getByRole("button", { name: /^Silence 1/ }).click();
  await page.getByRole("button", { name: "Delete marker" }).click();
  // With its marker gone, nothing is removed: the export would change nothing.
  await expect(page.getByTitle("No silence to remove")).toBeVisible();
  await expect(exportButton).toBeDisabled();
});
