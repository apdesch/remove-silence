import { expect, test, type Page } from "@playwright/test";
import openFixture from "./openFixture";

const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

const silences = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Silence \d/ });
};

const firstStart = async (page: Page) => {
  const name = (await silences(page).first().getAttribute("aria-label")) ?? "";
  return name.match(/\d+:\d\d:\d\d[:;.]\d\d/)?.[0] ?? "missing";
};

const open = (page: Page) => {
  return openFixture(page, { width: 1280, silenceCount: 3 });
};

test("playback keys work straight after choosing a file", async ({ page }) => {
  await open(page);
  const timecode = page.getByLabel("Current timecode");
  const start = await firstStart(page);
  await page.keyboard.press("ArrowDown");
  await expect(timecode).toHaveText(start);
  await page.keyboard.press("ArrowDown");
  await expect(timecode).not.toHaveText(start);
  await page.keyboard.press("ArrowUp");
  await expect(timecode).toHaveText(start);
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.keyboard.press("k");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

test("edit and view keys: skip, zoom, ripple, undo", async ({ page }) => {
  await open(page);
  const skip = page.getByRole("button", { name: "Skip silences" });
  await page.keyboard.press("s");
  await expect(skip).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Equal");
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeEnabled();
  await page.keyboard.press("Shift+Z");
  await expect(page.getByRole("button", { name: "Zoom out" })).toBeDisabled();
  await page.keyboard.press("Shift+Delete");
  await expect(silences(page)).toHaveCount(0);
  await page.keyboard.press("Control+z");
  await expect(silences(page)).toHaveCount(3);
});

test("region keys act on the selection; Alt nudges by ten", async ({
  page,
}) => {
  await open(page);
  const first = silences(page).first();
  await first.click();
  await page.keyboard.press("t");
  await expect(first).toHaveAccessibleName(/will be kept$/);
  const before = await firstStart(page);
  await page.keyboard.press("Alt+BracketRight");
  await expect.poll(() => firstStart(page)).not.toBe(before);
  await page.keyboard.press("Delete");
  await expect(silences(page)).toHaveCount(2);
});

test("keys typed into a field stay in the field", async ({ page }) => {
  await open(page);
  const threshold = page.getByLabel("Threshold").first();
  await threshold.click();
  await page.keyboard.press("s");
  const skip = page.getByRole("button", { name: "Skip silences" });
  await expect(skip).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByLabel("Current timecode")).toHaveText("0:00:00.00");
});

test("Ctrl+O opens the file picker", async ({ page }) => {
  await open(page);
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Control+o");
  await chooser;
});
