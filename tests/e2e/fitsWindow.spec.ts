import { expect, test } from "@playwright/test";

import fixturePath from "../../scripts/fixturePath";

const windowSizes = [
  { width: 1280, height: 480 },
  { width: 1280, height: 560 },
  { width: 800, height: 600 },
  { width: 375, height: 667 },
];

for (const size of windowSizes) {
  const name = `the app fits a ${size.width}×${size.height} window`;
  test(name, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/");
    const chooser = page.getByLabel("Choose file");
    await chooser.setInputFiles(fixturePath("tone-silence.wav"));
    const timeline = page.getByRole("region", { name: "Timeline" });
    const silences = timeline.getByRole("button", { name: /^Silence \d/ });
    await expect(silences).toHaveCount(3);
    const pageHeight = await page.evaluate(() => {
      return document.documentElement.scrollHeight;
    });
    expect(pageHeight).toBe(size.height);
    const box = await timeline.boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(size.height);
  });
}
