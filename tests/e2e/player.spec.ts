import { expect, test, type Page } from "@playwright/test";
import fixturePath from "../../scripts/fixturePath";

const openFixture = async (page: Page, name: string) => {
  await page.goto("/");
  await page.getByLabel("Choose file").setInputFiles(fixturePath(name));
  await expect(page.getByRole("banner").getByText(name)).toBeVisible();
};

const currentTimecode = (page: Page) => page.getByLabel("Current timecode");

const hasDrawnBars = async (page: Page) => {
  const canvas = page.locator("canvas").first();
  return canvas.evaluate((element: HTMLCanvasElement) => {
    const context = element.getContext("2d");
    const { width, height } = element;
    const pixels = context?.getImageData(0, 0, width, height).data ?? [];
    return Array.from(pixels).some((value, index) => index % 4 === 3 && value);
  });
};

const waveform = (page: Page) => {
  return page.getByRole("slider", { name: "Playhead position" });
};

test("an audio-only file shows its waveform", async ({ page }) => {
  await openFixture(page, "tone-silence.wav");
  await expect(waveform(page)).toBeVisible();
  await expect(page.getByTestId("playhead")).toBeVisible();
  await expect.poll(() => hasDrawnBars(page)).toBe(true);
});

test("clicking the waveform moves the playhead there", async ({ page }) => {
  await openFixture(page, "tone-silence.wav");
  const bounds = await waveform(page).boundingBox();
  if (!bounds) throw new Error("waveform is not visible");
  await waveform(page).click({ position: { x: bounds.width / 2, y: 10 } });
  await expect(currentTimecode(page)).toHaveText(/^00:00:05:/);
});

test("the waveform answers the keyboard", async ({ page }) => {
  await openFixture(page, "tone-silence.wav");
  await waveform(page).focus();
  await page.keyboard.press("ArrowRight");
  await expect(currentTimecode(page)).toHaveText("00:00:01:00");
  await page.keyboard.press("End");
  await expect(currentTimecode(page)).not.toHaveText("00:00:01:00");
  await page.keyboard.press("Home");
  await expect(currentTimecode(page)).toHaveText("00:00:00:00");
});

test("an audio-only file steps in hundredths", async ({ page }) => {
  await openFixture(page, "tone-silence.wav");
  await expect(currentTimecode(page)).toHaveText("00:00:00:00");
  await page.getByRole("button", { name: "Forward one frame" }).click();
  await expect(currentTimecode(page)).toHaveText("00:00:00:01");
  await page.getByRole("button", { name: "Back one frame" }).click();
  await expect(currentTimecode(page)).toHaveText("00:00:00:00");
});

test("play moves the timecode and turns into pause", async ({ page }) => {
  await openFixture(page, "tone-silence.wav");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(currentTimecode(page)).not.toHaveText("00:00:00:00");
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

test("a drop-frame file starts at its own timecode", async ({ page }) => {
  await openFixture(page, "dropframe-2997.mov");
  await expect(currentTimecode(page)).toHaveText("01:00:00;00");
});
