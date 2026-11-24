import { expect, test, type Page } from "@playwright/test";
import fixturePath from "../../scripts/fixturePath";

const openFixture = async (page: Page) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const chooser = page.getByLabel("Choose file");
  await chooser.setInputFiles(fixturePath("tone-silence.wav"));
  const header = page.getByRole("banner");
  await expect(header.getByText("tone-silence.wav")).toBeVisible();
};

const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

test("silences appear on the timeline as regions", async ({ page }) => {
  await openFixture(page);
  const regions = timeline(page).getByRole("button", { name: /^Silence \d/ });
  await expect(regions).toHaveCount(3);
  await expect(regions.first()).toHaveAccessibleName(
    /^Silence 1, 00:00:02:\d\d to 00:00:03:\d\d, will be removed$/,
  );
});

test("a region can be selected and cleared with Esc", async ({ page }) => {
  await openFixture(page);
  const first = timeline(page).getByRole("button", { name: /^Silence 1/ });
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(first).toHaveAttribute("aria-pressed", "false");
});

test("a press outside clears the selection, scrubbing keeps it", async ({
  page,
}) => {
  await openFixture(page);
  const first = timeline(page).getByRole("button", { name: /^Silence 1/ });
  await first.click();
  const area = await timeline(page).locator("canvas").boundingBox();
  if (!area) throw new Error("timeline is not visible");
  await page.mouse.click(area.x + area.width * 0.8, area.y + 10);
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("banner").click({ position: { x: 600, y: 10 } });
  await expect(first).toHaveAttribute("aria-pressed", "false");
});

test("the playhead at the last frame adds no scrollbar", async ({ page }) => {
  await openFixture(page);
  await page.getByRole("slider", { name: "Playhead position" }).press("End");
  const playhead = page.getByTestId("timeline-playhead");
  await expect(playhead).toHaveAttribute("style", /left: 100%/);
  const overflow = await playhead.evaluate((element) => {
    const scroller = element.closest("[data-keeps-selection]");
    if (!scroller) return -1;
    return scroller.scrollWidth - scroller.clientWidth;
  });
  expect(overflow).toBe(0);
});

test("clicking the ruler moves the playhead", async ({ page }) => {
  await openFixture(page);
  const area = await timeline(page).locator("canvas").boundingBox();
  if (!area) throw new Error("timeline is not visible");
  await page.mouse.click(area.x + area.width / 2, area.y + 10);
  await expect(page.getByLabel("Current timecode")).toHaveText(/^00:00:05:/);
});

test("the timeline zooms with buttons and Ctrl+wheel", async ({ page }) => {
  await openFixture(page);
  const track = timeline(page).locator(".overflow-x-auto");
  const isZoomed = () => {
    return track.evaluate((element) => {
      return element.scrollWidth > element.clientWidth + 1;
    });
  };
  await timeline(page).getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(isZoomed).toBe(true);
  await timeline(page).getByRole("button", { name: "Zoom to fit" }).click();
  await expect.poll(isZoomed).toBe(false);
  await track.hover();
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -400);
  await page.keyboard.up("Control");
  await expect.poll(isZoomed).toBe(true);
});
