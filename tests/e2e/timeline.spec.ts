import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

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
  const area = await timeline(page).locator("canvas").first().boundingBox();
  if (!area) throw new Error("timeline is not visible");
  await page.mouse.click(area.x + area.width * 0.8, area.y + 10);
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("banner").click({ position: { x: 600, y: 10 } });
  await expect(first).toHaveAttribute("aria-pressed", "false");
});

test("the playhead at the very end adds no scrollbar", async ({ page }) => {
  await openFixture(page, { width: 1280 });
  const waveform = page.getByRole("slider", { name: "Playhead position" });
  const bounds = await waveform.boundingBox();
  if (!bounds) throw new Error("waveform is not visible");
  const [right, y] = [bounds.x + bounds.width, bounds.y + 10];
  await page.mouse.move(right - 10, y);
  await page.mouse.down();
  await page.mouse.move(right + 10, y);
  await page.mouse.up();
  const playhead = page.getByTestId("timeline-playhead");
  const measure = () => {
    return playhead.evaluate((element) => {
      const scroller = element.closest("[data-timeline-scroller]");
      if (!(scroller instanceof HTMLElement)) return null;
      return {
        left: getComputedStyle(element).left,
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
  const area = await timeline(page).locator("canvas").first().boundingBox();
  if (!area) throw new Error("timeline is not visible");
  await page.mouse.click(area.x + area.width / 2, area.y + 10);
  await expect(page.getByLabel("Current timecode")).toHaveText(/^0:00:05\./);
});

test("the timeline zooms with buttons and Ctrl+wheel", async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(
    browserName === "webkit" && isMobile,
    "Playwright can't send wheel events to mobile WebKit",
  );
  await openFixture(page, { width: 1280 });
  const track = timeline(page).locator("[data-timeline-scroller]");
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

// Moves the playhead to a share of the track's width by clicking the ruler.
const clickRuler = async (page: Page, share: number) => {
  const ruler = page.getByRole("slider", { name: "Playhead position" });
  const box = await ruler.boundingBox();
  if (!box) throw new Error("the ruler is not visible");
  await page.mouse.click(box.x + box.width * share, box.y + 10);
};

const playheadX = async (page: Page) => {
  const box = await page.getByTestId("timeline-playhead").boundingBox();
  return box ? box.x + box.width / 2 : Number.NaN;
};

// The point in the middle of the view, as a share of the whole track.
const viewMiddle = (page: Page) => {
  return page.evaluate(() => {
    const scroller = document.querySelector("[data-timeline-scroller]");
    if (!(scroller instanceof HTMLElement)) return Number.NaN;
    const middle = scroller.scrollLeft + scroller.clientWidth / 2;
    return middle / scroller.scrollWidth;
  });
};

test("zoom keys and buttons keep the playhead in place", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await clickRuler(page, 0.4);
  const start = await playheadX(page);
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  const steps = [
    () => page.keyboard.press("Equal"),
    () => zoomIn.click(),
    () => page.keyboard.press("Minus"),
    () => page.keyboard.press("Equal"),
  ];
  for (const step of steps) {
    await step();
    // Within a pixel: the line and the scroll are whole pixels.
    const drift = async () => Math.abs((await playheadX(page)) - start);
    await expect.poll(drift).toBeLessThanOrEqual(1);
  }
});

test("scrolled away from the playhead, zoom keeps the middle", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await clickRuler(page, 0.8);
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  await zoomIn.click();
  await zoomIn.click();
  const scroller = page.locator("[data-timeline-scroller]");
  await scroller.evaluate((element) => element.scrollTo({ left: 0 }));
  const box = await scroller.boundingBox();
  const right = (box?.x ?? 0) + (box?.width ?? 0);
  await expect.poll(() => playheadX(page)).toBeGreaterThan(right);
  const before = await viewMiddle(page);
  await zoomIn.click();
  await expect.poll(() => viewMiddle(page)).toBeCloseTo(before, 3);
  expect(await playheadX(page)).toBeGreaterThan(right);
});

test("zoomed in, Tab walks sounds and silences drawn or not", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await clickRuler(page, 0.5);
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  while (await zoomIn.isEnabled()) await zoomIn.click();
  const silences = timeline(page).getByRole("button", { name: /^Silence \d/ });
  await expect(silences).toHaveCount(0);
  // Zooming keeps the playhead still, so with it in the middle only the
  // middle sound is drawn.
  await timeline(page).getByRole("button", { name: /^Sound 2,/ }).click();
  const focused = () => {
    return page.evaluate(() => document.activeElement?.ariaLabel ?? "");
  };
  for (const expected of [/^Silence 2,/, /^Sound 3,/]) {
    await page.keyboard.press("Tab");
    await expect.poll(focused).toMatch(expected);
  }
  for (const expected of [/^Silence 2,/, /^Sound 2,/, /^Silence 1,/]) {
    await page.keyboard.press("Shift+Tab");
    await expect.poll(focused).toMatch(expected);
  }
});

for (const width of [375, 768, 1280]) {
  test(`selecting doesn't move the track at ${width}px`, async ({ page }) => {
    await openFixture(page, { width, height: 800, silenceCount: 3 });
    const canvas = timeline(page).locator("canvas").first();
    const top = async () => (await canvas.boundingBox())?.y ?? -1;
    const before = await top();
    await timeline(page).getByRole("button", { name: /^Silence 1/ }).click();
    await expect(page.getByRole("button", { name: "Delete marker" }))
      .toBeVisible();
    expect(await top()).toBe(before);
    await timeline(page).getByRole("button", { name: /^Sound 2/ }).click();
    expect(await top()).toBe(before);
    await page.keyboard.press("Escape");
    expect(await top()).toBe(before);
  });
}

// Lane labels are text, never stretched; the ruler's own canvas draws its
// timecodes at full size: a font the canvas rejected would fall back to
// "10px sans-serif".
test.describe("on a Retina screen", () => {
  test.use({ deviceScaleFactor: 2 });

  test("ruler labels are drawn at full size", async ({ page }) => {
    await openFixture(page, {
      name: "tone-silence-stereo.wav",
      width: 1280,
      silenceCount: 3,
    });
    const timeline = page.getByRole("region", { name: "Timeline" });
    await expect(timeline.getByText("R", { exact: true })).toBeVisible();
    const ruler = timeline.locator("[data-timeline-ruler]");
    const font = await ruler.evaluate((canvas) => {
      if (!(canvas instanceof HTMLCanvasElement)) return "";
      return canvas.getContext("2d")?.font ?? "";
    });
    // 11 CSS pixels × 2, in the theme's mono font.
    expect(font).toMatch(/^22px .*mono/i);
  });
});

const middleShare = 0.85;

// Dispatches touch pointer events on the timeline: two fingers down near
// its right end, then one moves out, so the pinch zooms in.
const pinchNearEnd = (page: Page) => {
  const scroller = page.locator("[data-timeline-scroller]");
  return scroller.evaluate((element, share) => {
    const box = element.getBoundingClientRect();
    const send = (type: string, pointerId: number, x: number) => {
      element.dispatchEvent(new PointerEvent(type, {
        pointerId,
        pointerType: "touch",
        clientX: box.left + x,
        clientY: box.top + box.height / 2,
        bubbles: true,
      }));
    };
    const middle = box.width * share;
    send("pointerdown", 1, middle - 20);
    send("pointerdown", 2, middle + 20);
    send("pointermove", 2, middle + 60);
    send("pointerup", 1, middle - 20);
    send("pointerup", 2, middle + 60);
  }, middleShare);
};

// Where in the file (0 to 1) the point at 85% across the view now is.
const readPointAtMiddle = (page: Page) => {
  const scroller = page.locator("[data-timeline-scroller]");
  return scroller.evaluate((element, share) => {
    const middle = element.clientWidth * share;
    return (element.scrollLeft + middle) / element.scrollWidth;
  }, middleShare);
};

test("a touch pinch zooms around the fingers", async ({ page }) => {
  await openFixture(page, { width: 1280 });
  const scroller = page.locator("[data-timeline-scroller]");
  const startWidth = await scroller.evaluate((element) => element.scrollWidth);
  await pinchNearEnd(page);
  await expect.poll(() => scroller.evaluate((element) => element.scrollWidth))
    .toBeGreaterThan(startWidth);
  // The point between the fingers stays put while zooming, instead of the
  // track's start.
  await expect.poll(() => readPointAtMiddle(page)).toBeCloseTo(middleShare, 1);
});

// Six finger moves inside one frame, spreading from 40 px to 160 px apart.
const pinchQuickly = (page: Page) => {
  const scroller = page.locator("[data-timeline-scroller]");
  return scroller.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const send = (type: string, pointerId: number, x: number) => {
      element.dispatchEvent(new PointerEvent(type, {
        pointerId,
        pointerType: "touch",
        clientX: box.left + x,
        clientY: box.top + box.height / 2,
        bubbles: true,
      }));
    };
    send("pointerdown", 1, 100);
    send("pointerdown", 2, 140);
    const moves = [160, 180, 200, 220, 240, 260];
    for (const right of moves) send("pointermove", 2, right);
  });
};

test("a quick pinch keeps every step instead of jumping back", async ({
  page,
}) => {
  await openFixture(page, { width: 1280 });
  const scroller = page.locator("[data-timeline-scroller]");
  await pinchQuickly(page);
  // Fingers 4× as far apart: 4× the zoom, not just the last step's share.
  await expect.poll(() => scroller.evaluate((element) => {
    return element.scrollWidth / element.clientWidth;
  })).toBeCloseTo(4, 1);
});

// Zoomed in with the button, then a second finger lands far from the
// first, with no move yet: the zoom must not change.
test("putting two fingers down doesn't change the zoom", async ({ page }) => {
  await openFixture(page, { width: 1280 });
  await page.getByRole("button", { name: "Zoom in" }).click();
  const scroller = page.locator("[data-timeline-scroller]");
  const readZoom = () => scroller.evaluate((element) => {
    return element.scrollWidth / element.clientWidth;
  });
  await expect.poll(readZoom).toBeCloseTo(1.5, 1);
  await scroller.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const fingers = [{ pointerId: 1, x: 600 }, { pointerId: 2, x: 700 }];
    for (const { pointerId, x } of fingers) {
      element.dispatchEvent(new PointerEvent("pointerdown", {
        pointerId,
        pointerType: "touch",
        clientX: box.left + x,
        clientY: box.top + box.height / 2,
        bubbles: true,
      }));
    }
  });
  // A deliberate window: nothing should happen, with no event to wait on.
  await page.waitForTimeout(100);
  expect(await readZoom()).toBeCloseTo(1.5, 1);
});

type TouchType = "touchStart" | "touchMove" | "touchEnd";

test.describe("on touch, zoomed in", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("dragging the playhead moves it; the track still scrolls", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "touch is sent through Chromium");
    await openFixture(page, { width: 1280, silenceCount: 3 });
    const zoomIn = timeline(page).getByRole("button", { name: "Zoom in" });
    for (let step = 0; step < 3; step++) await zoomIn.click();
    const scroller = page.locator("[data-timeline-scroller]");
    const scrollLeft = () => scroller.evaluate((element) => element.scrollLeft);
    const timecode = page.getByLabel("Current timecode");
    const track = await scroller.boundingBox();
    if (!track) throw new Error("the timeline is not visible");
    await page.touchscreen.tap(track.x + track.width / 2, track.y + 80);
    const session = await page.context().newCDPSession(page);
    const touch = async (type: TouchType, x = 0, y = 0) => {
      const touchPoints = type === "touchEnd" ? [] : [{ x, y }];
      await session.send("Input.dispatchTouchEvent", { type, touchPoints });
    };
    const drag = async (x: number, y: number, distance: number) => {
      await touch("touchStart", x, y);
      const steps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const xs = steps.map((step) => x + (distance * step) / 10);
      for (const moveX of xs) await touch("touchMove", moveX, y);
      await touch("touchEnd");
      await page.waitForTimeout(300);
    };
    const playheadX = async () => {
      const box = await page.getByTestId("timeline-playhead").boundingBox();
      if (!box) throw new Error("the playhead is not visible");
      return box.x + box.width / 2;
    };

    const scrolledAt = await scrollLeft();
    const timeAtStart = await timecode.textContent();
    await drag(await playheadX(), track.y + 16, 60);
    expect(await scrollLeft()).toBe(scrolledAt);
    const timeAfterRuler = await timecode.textContent();
    expect(timeAfterRuler).not.toBe(timeAtStart);

    const lineX = await playheadX();
    await drag(lineX, track.y + 80, 60);
    expect(await scrollLeft()).toBe(scrolledAt);
    expect(await timecode.textContent()).not.toBe(timeAfterRuler);

    await drag(track.x + 60, track.y + track.height - 20, -100);
    expect(await scrollLeft()).toBeGreaterThan(scrolledAt);
  });
});
