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

const rulerY = async (page: Page) => {
  const canvas = await timeline(page).locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  return canvas.y + 10;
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

test("the hover playhead appears only when turned on", async ({ page }) => {
  await openFixture(page);
  const y = await rulerY(page);
  await page.mouse.move(640, y + 60);
  await expect(page.getByTestId("hover-playhead")).toHaveCount(0);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "Hover playhead" }).click();
  await page.keyboard.press("Escape");
  await page.mouse.move(600, y + 60);
  await page.mouse.move(640, y + 60);
  const hover = page.getByTestId("hover-playhead");
  await expect(hover).toBeVisible();
  await expect(hover).toHaveText(/^00:00:\d\d:\d\d$/);
});

test("the playhead snaps to a silence edge unless ⇧ is held", async ({
  page,
}) => {
  await openFixture(page);
  const first = silences(page).first();
  const name = (await first.getAttribute("aria-label")) ?? "";
  const start = name.match(/\d\d:\d\d:\d\d:\d\d/)?.[0] ?? "missing";
  const box = await first.boundingBox();
  if (!box) throw new Error("silence is not visible");
  const y = await rulerY(page);
  const current = page.getByLabel("Current timecode");
  await page.mouse.click(box.x + 4, y);
  await expect(current).toHaveText(start);
  await page.keyboard.down("Shift");
  await page.mouse.click(box.x + 4, y);
  await page.keyboard.up("Shift");
  await expect(current).not.toHaveText(start);
});

test("snapping and zoom controls show on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("tone-silence.wav"));
  await expect(silences(page)).toHaveCount(3);
  const labels = ["Snapping", "Zoom in", "Zoom out", "Zoom to fit"];
  const button = (name: string) => page.getByRole("button", { name });
  for (const label of labels) await expect(button(label)).toBeVisible();
});

test("the snapping toggle looks pressed while snapping is on", async ({
  page,
}) => {
  await openFixture(page);
  const snapping = page.getByRole("button", { name: "Snapping" });
  const background = () => {
    return snapping.evaluate((button) => {
      return getComputedStyle(button).backgroundColor;
    });
  };
  await expect(snapping).toHaveAttribute("aria-pressed", "true");
  const pressed = await background();
  await snapping.click();
  await expect(snapping).toHaveAttribute("aria-pressed", "false");
  await page.mouse.move(0, 0);
  await expect.poll(background).not.toBe(pressed);
});
