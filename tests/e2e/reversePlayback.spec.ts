import { expect, test } from "@playwright/test";
import openFixture from "./openFixture";
import readMediaTime from "./readMediaTime";

test("J plays backwards and K hands back where it stopped", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const start = await readMediaTime(page);
  await page.keyboard.press("j");
  await page.waitForTimeout(1500);
  await page.keyboard.press("k");
  await expect.poll(() => readMediaTime(page)).toBeLessThan(start - 0.5);
  const stopped = await readMediaTime(page);
  await page.waitForTimeout(300);
  expect(await readMediaTime(page)).toBe(stopped);
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

test("Play while reversing stops the tape first", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const start = await readMediaTime(page);
  await page.keyboard.press("j");
  await page.waitForTimeout(1200);
  await page.keyboard.press("l");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  // Forward play picks up from where the tape stopped, before the start.
  await expect.poll(() => readMediaTime(page)).toBeGreaterThan(0);
  expect(await readMediaTime(page)).toBeLessThan(start);
});

test("the timecode and playhead follow the tape while it plays", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.6, canvas.y + 10);
  const timecode = page.getByLabel("Current timecode");
  const playhead = page.getByTestId("timeline-playhead");
  const readLeft = async () => {
    return playhead.evaluate((element) => element.getBoundingClientRect().x);
  };
  const startCode = await timecode.textContent();
  const startLeft = await readLeft();
  await page.keyboard.press("j");
  await expect(timecode).not.toHaveText(startCode ?? "");
  const firstCode = await timecode.textContent();
  await expect(timecode).not.toHaveText(firstCode ?? "");
  expect(await readLeft()).toBeLessThan(startLeft);
  await page.keyboard.press("k");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  const stoppedCode = await timecode.textContent();
  await page.waitForTimeout(300);
  await expect(timecode).toHaveText(stoppedCode ?? "");
});
