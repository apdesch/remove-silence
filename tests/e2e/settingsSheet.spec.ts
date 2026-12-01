import { expect, test, type Page } from "@playwright/test";
import openFixture from "./openFixture";

// Phones only: larger screens keep the Settings dropdown (theme.spec.ts).
test.skip(({ isMobile }) => !isMobile);

const openSheet = async (page: Page) => {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
  // Not by name: on the Theme page the sheet is named "Theme".
  return page.getByRole("dialog");
};

test("Settings opens as a sheet that fits the phone", async ({ page }) => {
  await openFixture(page, { silenceCount: 3 });
  const sheet = await openSheet(page);
  const box = await sheet.boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  expect(box?.x).toBe(0);
  expect(box?.width).toBe(width);
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("appearance and theme apply from the sheet", async ({ page }) => {
  await page.goto("/");
  const sheet = await openSheet(page);
  await sheet.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await sheet.getByRole("button", { name: /^Theme/ }).click();
  // The list opens in place, inside the sheet, not beside it.
  const nord = sheet.getByRole("radio", { name: "Nord" });
  await nord.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "nord");
  await expect(nord).toHaveAttribute("aria-checked", "true");
  const nordBox = await nord.boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  expect((nordBox?.x ?? 0) + (nordBox?.width ?? 0)).toBeLessThanOrEqual(width);
  await sheet.getByRole("button", { name: "Theme" }).click();
  await expect(sheet.getByRole("heading", { name: "Appearance" }))
    .toBeVisible();
});

test("playback toggles and shortcuts work from the sheet", async ({
  page,
}) => {
  await openFixture(page, { silenceCount: 3 });
  const sheet = await openSheet(page);
  const scrub = sheet.getByRole("checkbox", { name: "Scrub audio" });
  const before = await scrub.getAttribute("aria-checked");
  await scrub.click();
  await expect(scrub).not.toHaveAttribute("aria-checked", before ?? "");
  await sheet.getByRole("radio", { name: "Fixed playhead" }).click();
  await expect(sheet.getByRole("radio", { name: "Fixed playhead" }))
    .toHaveAttribute("aria-checked", "true");
  await sheet.getByRole("button", { name: "Keyboard shortcuts…" }).click();
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" }))
    .toBeVisible();
  await expect(page.getByRole("dialog", { name: "Settings" })).toHaveCount(0);
});

test("the sheet closes with ✕ and with Esc", async ({ page }) => {
  await page.goto("/");
  let sheet = await openSheet(page);
  await sheet.getByRole("button", { name: "Close settings" }).click();
  await expect(sheet).toHaveCount(0);
  sheet = await openSheet(page);
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
});
