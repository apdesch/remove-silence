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

const toggleFor = (page: Page) => {
  return page.getByRole("button", { name: /detection settings$/ });
};

test("large screens collapse the Detection column", async ({ page }) => {
  await openAt(page, 1280);
  const detection = page.getByRole("region", { name: "Detection" });
  const video = page.getByRole("region", { name: "Video" });
  await expect(detection).toBeVisible();
  const before = await video.boundingBox();
  await toggleFor(page).click();
  await expect(detection).toBeHidden();
  await expect(toggleFor(page)).toHaveAttribute("aria-expanded", "false");
  const after = await video.boundingBox();
  expect(after?.width ?? 0).toBeGreaterThan(before?.width ?? 0);
});

for (const width of [375, 800]) {
  test(`at ${width}px Detection opens over the viewer`, async ({ page }) => {
    await openAt(page, width);
    const detection = page.getByRole("region", { name: "Detection" });
    const video = page.getByRole("region", { name: "Video" });
    await expect(detection).toBeHidden();
    const before = await video.boundingBox();
    await toggleFor(page).click();
    await expect(toggleFor(page)).toHaveAttribute("aria-expanded", "true");
    await expect(detection.getByLabel("Threshold").first()).toBeVisible();
    expect(await video.boundingBox()).toEqual(before);
    const timeline = page.getByRole("region", { name: "Timeline" });
    await expect(timeline.getByRole("button", { name: /^Silence 1/ }))
      .toBeInViewport();
    await toggleFor(page).click();
    await expect(detection).toBeHidden();
  });
}
