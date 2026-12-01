import { expect, test, type Page } from "@playwright/test";
import openFixture from "./openFixture";


const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

test("silences appear on the timeline as regions", async ({ page }) => {
  await openFixture(page, { width: 1280 });
  const regions = timeline(page).getByRole("button", { name: /^Silence \d/ });
  await expect(regions).toHaveCount(3);
  await expect(regions.first()).toHaveAccessibleName(
    /^Silence 1, 0:00:02\.\d\d to 0:00:03\.\d\d, will be removed$/,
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
      const scroller = element.closest("[data-timeline-scroller]");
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
  await expect(page.getByLabel("Current timecode")).toHaveText(/^0:00:05\./);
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
  // Zooming keeps the center still, so only the middle clip is drawn.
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

for (const width of [375, 768, 1280]) {
  test(`selecting doesn't move the track at ${width}px`, async ({ page }) => {
    await openFixture(page, { width, height: 800, silenceCount: 3 });
    const canvas = timeline(page).locator("canvas");
    const top = async () => (await canvas.boundingBox())?.y ?? -1;
    const before = await top();
    await timeline(page).getByRole("button", { name: /^Silence 1/ }).click();
    await expect(page.getByRole("button", { name: "Delete marker" }))
      .toBeVisible();
    expect(await top()).toBe(before);
    await timeline(page).getByRole("button", { name: /^Clip 2/ }).click();
    expect(await top()).toBe(before);
    await page.keyboard.press("Escape");
    expect(await top()).toBe(before);
  });
}

test.describe("on a Retina screen", () => {
  test.use({ deviceScaleFactor: 2 });

  test("ruler labels are drawn at full size", async ({ page }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    const timeline = page.getByRole("region", { name: "Timeline" });
    const font = await timeline.locator("canvas").evaluate((canvas) => {
      if (!(canvas instanceof HTMLCanvasElement)) return "";
      return canvas.getContext("2d")?.font ?? "";
    });
    // 10 CSS pixels × 2, in the theme's mono font: a font the canvas
    // rejected would fall back to "10px sans-serif".
    expect(font).toMatch(/^20px .*mono/i);
  });
});

const itemStart = async (page: Page, name: RegExp) => {
  const clip = timeline(page).getByRole("button", { name });
  const label = (await clip.getAttribute("aria-label")) ?? "";
  const start = label.match(/\d+:\d\d:\d\d[:;.]\d\d/)?.[0] ?? "missing";
  const box = await clip.boundingBox();
  if (!box) throw new Error("item is not visible");
  return { clip, start, box };
};

test("a click on a clip selects it and moves the playhead there", async ({
  page,
}) => {
  await openFixture(page, { width: 1280 });
  const { clip, start, box } = await itemStart(page, /^Clip 2,/);
  // Near the clip's start edge, snapping lands exactly on it.
  await page.mouse.click(box.x + 4, box.y + box.height / 2);
  await expect(clip).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Current timecode")).toHaveText(start);
});

test("a click on a silence selects it and moves the playhead there", async ({
  page,
}) => {
  await openFixture(page, { width: 1280 });
  const silence = await itemStart(page, /^Silence 1,/);
  const { clip, start, box } = silence;
  await page.mouse.click(box.x + 4, box.y + box.height / 2);
  await expect(clip).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Current timecode")).toHaveText(start);
});

test("a drag over a clip, or Enter on it, never moves the playhead", async ({
  page,
}) => {
  await openFixture(page, { width: 1280 });
  const current = page.getByLabel("Current timecode");
  const before = await current.textContent();
  const { clip, box } = await itemStart(page, /^Clip 2,/);
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, y, { steps: 5 });
  await page.mouse.up();
  await expect(current).toHaveText(before ?? "missing");
  await clip.focus();
  await page.keyboard.press("Enter");
  await expect(clip).toHaveAttribute("aria-pressed", "true");
  await expect(current).toHaveText(before ?? "missing");
});
