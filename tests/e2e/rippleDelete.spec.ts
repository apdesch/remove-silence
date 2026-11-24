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

const clips = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Clip \d/ });
};

// The fixture ends in a silence, so three silences leave three clips.
const rippleDelete = async (page: Page) => {
  await page.getByRole("button", { name: "Ripple delete" }).click();
  await expect(clips(page)).toHaveCount(3);
};

test("ripple delete leaves clips and undo restores", async ({
  page,
}) => {
  await openFixture(page);
  await rippleDelete(page);
  await expect(silences(page)).toHaveCount(0);
  await page.getByRole("banner").getByRole("button", { name: "Undo" }).click();
  await expect(silences(page)).toHaveCount(3);
});

test("a clip can be deleted after a cut", async ({ page }) => {
  await openFixture(page);
  await rippleDelete(page);
  await clips(page).nth(1).click();
  await page.getByRole("button", { name: "Delete clip" }).click();
  await expect(clips(page)).toHaveCount(2);
});
