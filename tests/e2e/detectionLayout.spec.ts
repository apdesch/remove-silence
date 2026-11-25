import { expect, test, type Page } from "@playwright/test";
import openFixture from "./openFixture";


const toggleFor = (page: Page) => {
  return page.getByRole("button", { name: /detection settings$/ });
};

test("large screens collapse the Detection column", async ({ page }) => {
  await openFixture(page, { width: 1280, height: 900 });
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
    await openFixture(page, { width, height: 900 });
    // Measure once the stage has settled: the waveform is drawn.
    const stage = page.getByRole("slider", { name: "Playhead position" });
    await expect(stage).toBeVisible();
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

test("the detection toggle looks pressed while the panel shows", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, height: 900 });
  const toggle = toggleFor(page);
  const background = () => {
    return toggle.evaluate((button) => {
      return getComputedStyle(button).backgroundColor;
    });
  };
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const shown = await background();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await page.mouse.move(0, 0);
  await expect.poll(background).not.toBe(shown);
});
