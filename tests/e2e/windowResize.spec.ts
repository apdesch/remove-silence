import { expect, test } from "@playwright/test";

import type { Locator, Page } from "@playwright/test";

import openFixture from "./openFixture";

type Row = Readonly<{ top: number; height: number }>;

const rowOf = async (locator: Locator): Promise<Row> => {
  const box = await locator.boundingBox();
  const top = Math.round(box?.y ?? -1);
  return { top, height: Math.round(box?.height ?? -1) };
};

const centerOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  return Math.round((box?.y ?? 0) + (box?.height ?? 0) / 2);
};

const button = (page: Page, name: string) => {
  return page.getByRole("button", { name, exact: true });
};

// Phones have their own layout; from tablet width up nothing may wrap.
const widths = Array.from({ length: 21 }, (_, step) => 1280 - step * 32);

test.skip(
  () => test.info().project.use.isMobile === true,
  "resizes a desktop window",
);

test("the transport and timeline toolbar stay one row", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: /^Silence 1,/ }).click();
  const play = button(page, "Play");
  const timecode = page.getByLabel("Current timecode");
  const remove = button(page, "Delete marker");
  const fit = button(page, "Zoom to fit");
  const heading = page.getByRole("heading", { name: "Timeline" });
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    expect(await centerOf(timecode), `timecode at ${width}`)
      .toBe(await centerOf(play));
    // The total shows only when it fits beside it, never on a line below.
    const total = page.getByText(/^\/ \d/);
    if (await total.isVisible()) {
      expect(Math.abs(await centerOf(total) - await centerOf(play)))
        .toBeLessThan(8);
    }
    expect(await centerOf(fit), `tools at ${width}`)
      .toBe(await centerOf(remove));
    expect(await centerOf(heading), `heading at ${width}`)
      .toBe(await centerOf(remove));
  }
});

test("selecting and clearing never move the timeline", async ({ page }) => {
  await openFixture(page, { width: 900, silenceCount: 3 });
  const ruler = page.locator("[data-timeline-scroller]");
  const fit = button(page, "Zoom to fit");
  const before = [await rowOf(ruler), await rowOf(fit)];
  await page.getByRole("button", { name: /^Silence 1,/ }).click();
  expect([await rowOf(ruler), await rowOf(fit)]).toEqual(before);
  await page.keyboard.press("Escape");
  expect([await rowOf(ruler), await rowOf(fit)]).toEqual(before);
});

test("stepping through silences never changes the stepper's width", async ({
  page,
}) => {
  await openFixture(page, { width: 900, silenceCount: 3 });
  const stepper = page.getByRole("group", { name: "Silences" });
  const width = (await stepper.boundingBox())?.width;
  // The first press lands on silence 1, ahead of the playhead.
  await button(page, "Next silence").click();
  await button(page, "Next silence").click();
  await expect(stepper.getByText("2/3", { exact: true })).toBeVisible();
  expect((await stepper.boundingBox())?.width).toBe(width);
});

// Resizing the window stays smooth: while it's dragged the browser stretches
// the waveform's last picture, and the waveform is redrawn once it stops.
test("the waveform is redrawn once a resize stops", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const widths = await page.evaluate(async () => {
    const scroller = document.querySelector("[data-timeline-scroller]");
    const canvas = scroller?.querySelector("[data-track-content] canvas");
    if (!scroller || !(canvas instanceof HTMLCanvasElement)) return [];
    const nextFrame = () => new Promise(requestAnimationFrame);
    const before = canvas.width;
    const resized = new Promise<number>((resolve) => {
      let calls = 0;
      // Made after the app's observers, so it runs after them, before paint.
      const observer = new ResizeObserver(() => {
        calls += 1;
        if (calls < 2) return;
        observer.disconnect();
        resolve(canvas.width);
      });
      observer.observe(scroller);
    });
    // Two frames: the observer's first call comes after the first one's.
    await nextFrame();
    await nextFrame();
    document.querySelector("main")?.style.setProperty("width", "1000px");
    return [before, await resized];
  });
  expect(widths).toHaveLength(2);
  expect(widths[1], "no redraw while resizing").toBe(widths[0]);
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = timeline.locator("[data-track-content] canvas");
  const isRedrawn = () => {
    return canvas.evaluate((element) => {
      if (!(element instanceof HTMLCanvasElement)) return false;
      const width = element.clientWidth * window.devicePixelRatio;
      return element.width === Math.round(width);
    });
  };
  await expect.poll(isRedrawn).toBe(true);
});

// The ruler has a small canvas of its own, repainted in the frame the window
// resizes, so its timecodes never stretch; the waveform's waits (above).
test("the ruler repaints in the frame the window resizes", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const sizes = await page.evaluate(async () => {
    const scroller = document.querySelector("[data-timeline-scroller]");
    const ruler = document.querySelector("[data-timeline-ruler]");
    if (!scroller || !(ruler instanceof HTMLCanvasElement)) return [];
    const nextFrame = () => new Promise(requestAnimationFrame);
    const resized = new Promise<number[]>((resolve) => {
      let calls = 0;
      // Made after the app's observers, so it runs after them, before paint.
      const observer = new ResizeObserver(() => {
        calls += 1;
        if (calls < 2) return;
        observer.disconnect();
        const onScreen = Math.round(ruler.clientWidth * devicePixelRatio);
        resolve([ruler.width, onScreen]);
      });
      observer.observe(scroller);
    });
    // Two frames: the observer's first call comes after the first one's.
    await nextFrame();
    await nextFrame();
    document.querySelector("main")?.style.setProperty("width", "1000px");
    return resized;
  });
  expect(sizes).toHaveLength(2);
  expect(sizes[0], "the ruler's pixels match its new width").toBe(sizes[1]);
});

test("the playhead stretches with the track while resizing", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const content = page.locator("[data-track-content]");
  const box = await content.boundingBox();
  if (!box) throw new Error("the track is not visible");
  await page.mouse.click(box.x + box.width * 0.6, box.y + 10);
  const worstDrift = await page.evaluate(async () => {
    const track = document.querySelector("[data-track-content]");
    const line = document.querySelector("[data-testid='timeline-playhead']");
    const main = document.querySelector("main");
    if (!track || !line || !main) return Number.POSITIVE_INFINITY;
    const nextFrame = () => new Promise(requestAnimationFrame);
    const share = () => {
      const area = track.getBoundingClientRect();
      const mark = line.getBoundingClientRect();
      return (mark.left + mark.width / 2 - area.left) / area.width;
    };
    const start = share();
    let worst = 0;
    // A resize that never pauses long enough for the track to re-measure.
    for (let step = 0; step < 20; step += 1) {
      main.style.setProperty("width", `${1200 - step * 15}px`);
      await nextFrame();
      const drift = Math.abs(share() - start);
      worst = Math.max(worst, drift * track.getBoundingClientRect().width);
    }
    return worst;
  });
  expect(worstDrift).toBeLessThanOrEqual(1);
});
