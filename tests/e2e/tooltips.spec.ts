import { expect, test } from "@playwright/test";

import openFixture from "./openFixture";

// Tooltips are for a mouse and a keyboard; touch screens show none.
test.skip(({ isMobile }) => isMobile, "tooltips are a desktop feature");

test("terse buttons show a tooltip on hover", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 1280 });
  const tooltip = page.getByRole("tooltip");
  const buttons: [string | RegExp, string][] = [
    ["Settings", "Settings"],
    [/^Speed,/, "Playback speed"],
    ["Volume", "Volume"],
  ];
  for (const [name, label] of buttons) {
    await page.getByRole("button", { name, exact: true }).hover();
    await expect(tooltip).toHaveText(label);
    // In steps, as a real pointer moves: Radix keeps a tooltip open while
    // the pointer could be heading for it, judged on the next move.
    await page.mouse.move(640, 400, { steps: 5 });
    await expect(tooltip).toHaveCount(0);
  }
});

// A closing menu hands focus back to its button: only keyboard focus may
// open the tooltip, so choosing with the mouse leaves none behind.
test("closing a menu with the mouse leaves no tooltip", async ({ page }) => {
  await openFixture(page, { name: "tone-silence.mp4", width: 1280 });
  const speed = page.getByRole("button", { name: /^Speed,/ });
  await speed.click();
  await page.getByRole("menuitemradio", { name: "1.5×" }).click();
  await expect(speed).toBeFocused();
  await page.mouse.move(640, 400, { steps: 5 });
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tooltip")).toHaveText("Playback speed");
});
