import { expect  } from "@playwright/test";

import type { Page } from "@playwright/test";

import fixturePath from "../../scripts/fixturePath";

type FixtureOptions = Readonly<{
  name?: string;
  width?: number;
  height?: number;
  silenceCount?: number;
}>;

// Opens a fixture in the app and waits for it: its name in the header, and
// its silences on the timeline when a count is given. Without a width the
// project's own viewport (desktop or phone) is kept.
const openFixture = async (page: Page, options: FixtureOptions = {}) => {
  const { name = "tone-silence.wav", width, height = 800 } = options;
  if (width) await page.setViewportSize({ width, height });
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles(fixturePath(name));
  await expect(page.getByRole("banner").getByText(name)).toBeVisible();
  if (options.silenceCount === undefined) return;
  const silences = page.getByRole("button", { name: /^Silence \d/ });
  await expect(silences).toHaveCount(options.silenceCount);
};

export default openFixture;
