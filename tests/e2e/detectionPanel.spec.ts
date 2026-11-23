import { expect, test, type Page } from "@playwright/test";
import fixturePath from "../../scripts/fixturePath";

const openFixture = async (page: Page, name: string) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles(fixturePath(name));
  await expect(page.getByRole("banner").getByText(name)).toBeVisible();
};

const panel = (page: Page) => page.getByRole("region", { name: "Detection" });

test("detection runs on open and follows the sliders", async ({ page }) => {
  await openFixture(page, "tone-silence.wav");
  await expect(panel(page).getByText("3 silences found")).toBeVisible();
  const minimum = page.getByLabel("Minimum to strip").first();
  await minimum.fill("60");
  await minimum.press("Enter");
  await expect(panel(page).getByText("2 silences found")).toBeVisible();
});

test("the number box steps, clamps and rejects junk", async ({ page }) => {
  await openFixture(page, "tone-silence.wav");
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
