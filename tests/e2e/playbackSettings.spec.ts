import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import audioTimecodeSeconds from "./audioTimecodeSeconds";
import jumpSlack from "./jumpSlack";
import openFixture from "./openFixture";
import readMediaTime from "./readMediaTime";
import sampleMediaTimes from "./sampleMediaTimes";


const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" });

const silences = (page: Page) => {
  return timeline(page).getByRole("button", { name: /^Silence \d/ });
};

const rulerY = async (page: Page) => {
  const canvas = await timeline(page).locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  return canvas.y + 10;
};

test("zoomed-in playback keeps the playhead in view", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  await zoomIn.click();
  await zoomIn.click();
  await zoomIn.click();
  await zoomIn.click();
  await page.getByRole("button", { name: "Play" }).click();
  const playhead = page.getByTestId("timeline-playhead");
  const scroller = playhead.locator(
    "xpath=ancestor::*[@data-timeline-scroller]",
  );
  await expect.poll(() => scroller.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  await expect(playhead).toBeInViewport();
});

test("the hover playhead appears only when turned on", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const canvas = await timeline(page).locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  const y = canvas.y + canvas.height / 2;
  await page.mouse.move(640, y);
  await expect(page.getByTestId("hover-playhead")).toHaveCount(0);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "Hover playhead" }).click();
  await page.keyboard.press("Escape");
  await page.mouse.move(600, y);
  await page.mouse.move(640, y);
  const hover = page.getByTestId("hover-playhead");
  await expect(hover).toBeVisible();
  await expect(hover).toHaveText(/^0:00:\d\d\.\d\d$/);
});

test("the playhead snaps to a silence edge unless ⇧ is held", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const first = silences(page).first();
  const name = (await first.getAttribute("aria-label")) ?? "";
  const start = name.match(/\d+:\d\d:\d\d[:;.]\d\d/)?.[0] ?? "missing";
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

test("a phone's timeline tools fit one row; pinch zooms", async ({ page }) => {
  await openFixture(page, { width: 375, height: 667, silenceCount: 3 });
  const labels = ["Delete", "Split clip", "Ripple delete", "Snapping"];
  const button = (name: string) => {
    return page.getByRole("button", { name, exact: true });
  };
  const tops = [];
  for (const label of labels) {
    await expect(button(label)).toBeVisible();
    tops.push((await button(label).boundingBox())?.y);
  }
  expect(new Set(tops).size).toBe(1);
  if (test.info().project.use.isMobile !== true) return;
  await expect(button("Zoom in")).toBeHidden();
  await expect(button("Zoom out")).toBeHidden();
});

test("the snapping toggle looks pressed while snapping is on", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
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

test("skip silences plays past silences marked for removal", async ({
  page,
  browserName,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const name = (await silences(page).first().getAttribute("aria-label")) ?? "";
  const [start = "", end = ""] = name.match(/\d+:\d\d:\d\d[:;.]\d\d/g) ?? [];
  const skip = page.getByRole("button", { name: "Skip silences" });
  await expect(skip).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Play" }).click();
  const samples = await sampleMediaTimes(page);
  const silenceStart = audioTimecodeSeconds(start);
  const silenceEnd = audioTimecodeSeconds(end);
  const inside = samples.filter((time) => {
    return time > silenceStart + jumpSlack(browserName)
      && time < silenceEnd - 0.1;
  });
  expect(samples.at(-1) ?? 0).toBeGreaterThan(silenceEnd);
  expect(inside).toEqual([]);
});

test("the silence stepper jumps between silences", async ({ page }) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const second = silences(page).nth(1);
  const name = (await second.getAttribute("aria-label")) ?? "";
  const start = name.match(/\d+:\d\d:\d\d[:;.]\d\d/)?.[0] ?? "missing";
  await expect(page.getByText("1/3", { exact: true })).toBeVisible();
  const next = page.getByRole("button", { name: "Next silence" });
  await next.click();
  await next.click();
  await expect(page.getByLabel("Current timecode")).toHaveText(start);
  await expect(page.getByText("2/3", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Previous silence" }).click();
  await expect(page.getByText("1/3", { exact: true })).toBeVisible();
});

test("loop starts again from the top instead of stopping", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const loop = page.getByRole("button", { name: "Loop" });
  await loop.click();
  await expect(loop).toHaveAttribute("aria-pressed", "true");
  const canvas = await timeline(page).locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.72, canvas.y + 10);
  await page.getByRole("button", { name: "Play" }).click();
  const time = () => readMediaTime(page);
  await expect.poll(time, { timeout: 4000 }).toBeLessThan(1);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("skipping keeps working in a hidden tab", async ({ page }) => {
  // A hidden tab: no animation frames, and the page reports itself hidden.
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
    Object.defineProperty(document, "hidden", { get: () => true });
  });
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const name = (await silences(page).first().getAttribute("aria-label")) ?? "";
  const [start = "", end = ""] = name.match(/\d+:\d\d:\d\d[:;.]\d\d/g) ?? [];
  await page.getByRole("button", { name: "Play" }).click();
  const samples = await sampleMediaTimes(page);
  // Time updates come about every 250 ms, so allow that much overshoot.
  const silenceStart = audioTimecodeSeconds(start);
  const silenceEnd = audioTimecodeSeconds(end);
  const inside = samples.filter((time) => {
    return time > silenceStart + 0.35 && time < silenceEnd - 0.1;
  });
  expect(samples.at(-1) ?? 0).toBeGreaterThan(silenceEnd);
  expect(inside).toEqual([]);
});

test("holding a drag past the left edge doesn't run the playhead off", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "Fixed playhead" }).click();
  await page.keyboard.press("Escape");
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  for (let index = 0; index < 3; index += 1) await zoomIn.click();
  const canvas = await timeline(page).locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width / 2, canvas.y + 10);
  await page.getByRole("button", { name: "Play" }).click();
  await expect.poll(() => readMediaTime(page)).toBeGreaterThan(3.5);
  const before = await readMediaTime(page);
  const y = canvas.y + 10;
  await page.mouse.move(canvas.x + canvas.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(canvas.x + 4, y, { steps: 5 });
  // Holding the pointer near the edge for a while is what this test checks.
  await page.waitForTimeout(400);
  // Half the zoomed view is about 1.6 s back. Following under the held
  // pointer used to run the playhead all the way to 0.
  expect(await readMediaTime(page)).toBeGreaterThan(before - 2.5);
  await page.mouse.up();
});

test("with Loop on, a drag held past the end stays at the end", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "GStreamer never lands a seek to end");
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: "Loop" }).click();
  const canvas = await timeline(page).locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  const y = canvas.y + 10;
  const seeks = await page.evaluate(() => {
    const media = document.querySelector("video, audio");
    const log: number[] = [];
    media?.addEventListener("seeking", () => {
      if (media instanceof HTMLMediaElement) log.push(media.currentTime);
    });
    Object.assign(window, { seekLog: log });
    return log.length;
  });
  expect(seeks).toBe(0);
  await page.mouse.move(canvas.x + canvas.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(canvas.x + canvas.width + 40, y, { steps: 6 });
  await page.mouse.move(canvas.x + canvas.width + 60, y, { steps: 6 });
  await page.mouse.up();
  const times: number[] = await page.evaluate(() => {
    return Reflect.get(window, "seekLog");
  });
  // A seek to the very end used to make Loop jump back to the start.
  expect(times.filter((time) => time < 1)).toEqual([]);
  await expect(page.getByLabel("Current timecode")).not.toHaveText(
    "0:00:00.00",
  );
});

test("switching to Fixed playhead centers it at once, while paused", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  for (let press = 0; press < 3; press += 1) await zoomIn.click();
  const canvas = await timeline(page).locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  // Near the right edge of the view, so centering has to scroll.
  await page.mouse.click(canvas.x + canvas.width * 0.9, canvas.y + 10);
  const playhead = page.getByTestId("timeline-playhead");
  const scroller = playhead.locator(
    "xpath=ancestor::*[@data-timeline-scroller]",
  );
  const offsetInView = () => {
    return playhead.evaluate((element) => {
      const view = element.closest("[data-timeline-scroller]");
      const box = element.getBoundingClientRect();
      const viewBox = view?.getBoundingClientRect();
      return viewBox ? (box.x - viewBox.x) / viewBox.width : -1;
    });
  };
  const before = await scroller.evaluate((element) => element.scrollLeft);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "Fixed playhead" }).click();
  await page.keyboard.press("Escape");
  await expect.poll(offsetInView).toBeCloseTo(0.5, 1);
  expect(await scroller.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(before);
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});

test("a click on the viewer's waveform off view centers the playhead", async ({
  page,
}) => {
  await openFixture(page, { width: 1280, silenceCount: 3 });
  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  for (let press = 0; press < 6; press += 1) await zoomIn.click();
  const stage = page.getByRole("slider", { name: "Playhead position" });
  const box = await stage.boundingBox();
  if (!box) throw new Error("the viewer's waveform is not visible");
  const playhead = page.getByTestId("timeline-playhead");
  const scroller = playhead.locator(
    "xpath=ancestor::*[@data-timeline-scroller]",
  );
  const offsetInView = () => {
    return playhead.evaluate((element) => {
      const view = element.closest("[data-timeline-scroller]");
      const line = element.getBoundingClientRect();
      const viewBox = view?.getBoundingClientRect();
      return viewBox ? (line.x - viewBox.x) / viewBox.width : -1;
    });
  };
  const y = box.y + box.height / 2;
  await page.mouse.click(box.x + box.width * 0.6, y);
  await expect.poll(offsetInView).toBeCloseTo(0.5, 1);
  // A point still in view leaves the timeline where it is.
  const scrolled = await scroller.evaluate((element) => element.scrollLeft);
  await page.mouse.click(box.x + box.width * 0.602, y);
  await expect.poll(offsetInView).toBeGreaterThan(0.5);
  expect(await scroller.evaluate((element) => element.scrollLeft))
    .toBe(scrolled);
});
