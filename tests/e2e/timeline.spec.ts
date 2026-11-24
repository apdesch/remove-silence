import { expect, test, type Page } from "@playwright/test";
import openFixture from "./openFixture";


const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

test("silences appear on the timeline as regions", async ({ page }) => {
  await openFixture(page, { width: 1280 });
  const regions = timeline(page).getByRole("button", { name: /^Silence \d/ });
  await expect(regions).toHaveCount(3);
  await expect(regions.first()).toHaveAccessibleName(
    /^Silence 1, 00:00:02:\d\d to 00:00:03:\d\d, will be removed$/,
  );
});

test("a region can be selected and cleared with Esc", async ({ page }) => {
  await openFixture(page, { width: 1280 });
  const first = timeline(page).getByRole("button", { name: /^Silence 1/ });
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(first).toHaveAttribute("aria-pressed", "false");
});

test("a press outside clears the selection, scrubbing keeps it", async ({
  page,
}) => {
  await openFixture(page, { width: 1280 });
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
  await openFixture(page, { width: 1280 });
  await page.getByRole("slider", { name: "Playhead position" }).press("End");
  const playhead = page.getByTestId("timeline-playhead");
  const measure = () => {
    return playhead.evaluate((element) => {
      const scroller = element.closest("[data-keeps-selection]");
      if (!(scroller instanceof HTMLElement)) return null;
      return {
        left: element.style.left,
        overflow: scroller.scrollWidth - scroller.clientWidth,
        width: `${scroller.clientWidth}px`,
      };
    });
  };
  await expect.poll(async () => {
    const found = await measure();
    return found?.left === found?.width && found?.overflow === 0;
  }).toBe(true);
});

test("clicking the ruler moves the playhead", async ({ page }) => {
  await openFixture(page, { width: 1280 });
  const area = await timeline(page).locator("canvas").boundingBox();
  if (!area) throw new Error("timeline is not visible");
  await page.mouse.click(area.x + area.width / 2, area.y + 10);
  await expect(page.getByLabel("Current timecode")).toHaveText(/^00:00:05:/);
});

test("the timeline zooms with buttons and Ctrl+wheel", async ({ page }) => {
  await openFixture(page, { width: 1280 });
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

test("zoomed in, Tab walks clips and silences drawn or not", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  while (await zoomIn.isEnabled()) await zoomIn.click();
  const silences = timeline(page).getByRole("button", { name: /^Silence \d/ });
  await expect(silences).toHaveCount(0);
  // Zooming keeps the centre still, so only the middle clip is drawn.
  await timeline(page).getByRole("button", { name: /^Clip 2,/ }).click();
  const focused = () => {
    return page.evaluate(() => document.activeElement?.ariaLabel ?? "");
  };
  for (const expected of [/^Silence 2,/, /^Clip 3,/]) {
    await page.keyboard.press("Tab");
    await expect.poll(focused).toMatch(expected);
  }
  for (const expected of [/^Silence 2,/, /^Clip 2,/, /^Silence 1,/]) {
    await page.keyboard.press("Shift+Tab");
    await expect.poll(focused).toMatch(expected);
  }
});

test("a drag that leaves the window by the left stays at the start", async ({
  page,
}) => {
  await openFixture(page, { width: 1280 });
  const area = await timeline(page).locator("canvas").boundingBox();
  if (!area) throw new Error("timeline is not visible");
  const y = area.y + 10;
  await page.mouse.move(area.x + area.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(-30, y, { steps: 5 });
  // The app's browser pane reports a pointer that has left it far off to
  // the right; it used to flip the playhead to the end.
  await page.mouse.move(60_000, y);
  await page.mouse.up();
  await expect(page.getByLabel("Current timecode")).toHaveText("00:00:00:00");
});
