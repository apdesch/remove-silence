import { expect, test, type Page } from "@playwright/test";
import fixturePath from "../../scripts/fixturePath";

const openFixture = async (page: Page) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("tone-silence.wav"));
  await expect(silences(page)).toHaveCount(3);
};

const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

const silences = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Silence \d/ });
};

test("zoomed-in playback keeps the playhead in view", async ({ page }) => {
  await openFixture(page);
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  await zoomIn.click();
  await zoomIn.click();
  await zoomIn.click();
  await zoomIn.click();
  await page.getByRole("button", { name: "Play" }).click();
  const playhead = page.getByTestId("timeline-playhead");
  const scroller = playhead.locator("xpath=ancestor::*[@data-keeps-selection]");
  await expect.poll(() => scroller.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  await expect(playhead).toBeInViewport();
});
