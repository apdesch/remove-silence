import { expect, test, type Page } from "@playwright/test";
import fixturePath from "../../scripts/fixturePath";

const openAt = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("tone-silence.wav"));
  await expect(page.getByText("Audio only").or(page.getByRole("slider", {
    name: "Playhead position",
  }))).toBeVisible();
};

test("tablets open Detection as a side sheet", async ({ page }) => {
  await openAt(page, 800);
  await expect(page.getByRole("region", { name: "Detection" })).toHaveCount(0);
  await page.getByRole("button", { name: "Detection settings" }).click();
  const sheet = page.getByRole("dialog", { name: "Detection" });
  await expect(sheet.getByText("3 silences found")).toBeVisible();
  await expect(sheet.getByLabel("Threshold").first()).toHaveValue("-40.0");
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();
});

test("phones peek at the result and open the sliders", async ({ page }) => {
  await openAt(page, 375);
  const handle = page.getByRole("button", { name: /Detection/ });
  await expect(handle).toContainText("3 silences found");
  await expect(page.getByLabel("Threshold")).toHaveCount(0);
  await handle.click();
  await expect(handle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByLabel("Threshold").first()).toBeVisible();
  await handle.click();
  await expect(page.getByLabel("Threshold")).toHaveCount(0);
});
