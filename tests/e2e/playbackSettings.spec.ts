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

test("skip silences plays past silences marked for removal", async ({
  page,
}) => {
  await openFixture(page);
  const name = (await silences(page).first().getAttribute("aria-label")) ?? "";
  const [start = "", end = ""] = name.match(/\d\d:\d\d:\d\d:\d\d/g) ?? [];
  const toSeconds = (timecode: string) => {
    const [, , seconds = 0, frames = 0] = timecode.split(":").map(Number);
    return seconds + frames / 100;
  };
  const skip = page.getByRole("button", { name: "Skip silences" });
  await skip.click();
  await expect(skip).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Play" }).click();
  const samples = await page.evaluate(async () => {
    const media = document.querySelector("audio, video");
    const times: number[] = [];
    if (!(media instanceof HTMLMediaElement)) return times;
    for (let index = 0; index < 60; index += 1) {
      times.push(media.currentTime);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    return times;
  });
  const [silenceStart, silenceEnd] = [toSeconds(start), toSeconds(end)];
  const inside = samples.filter((time) => {
    return time > silenceStart + 0.1 && time < silenceEnd - 0.1;
  });
  expect(samples.at(-1) ?? 0).toBeGreaterThan(silenceEnd);
  expect(inside).toEqual([]);
});

test("the silence stepper jumps between silences", async ({ page }) => {
  await openFixture(page);
  const second = silences(page).nth(1);
  const name = (await second.getAttribute("aria-label")) ?? "";
  const start = name.match(/\d\d:\d\d:\d\d:\d\d/)?.[0] ?? "missing";
  await expect(page.getByText("Silence 1 of 3")).toBeVisible();
  const next = page.getByRole("button", { name: "Next silence" });
  await next.click();
  await next.click();
  await expect(page.getByLabel("Current timecode")).toHaveText(start);
  await expect(page.getByText("Silence 2 of 3")).toBeVisible();
  await page.getByRole("button", { name: "Previous silence" }).click();
  await expect(page.getByText("Silence 1 of 3")).toBeVisible();
});

test("loop starts again from the top instead of stopping", async ({
  page,
}) => {
  await openFixture(page);
  await page.getByRole("button", { name: "Skip silences" }).click();
  const loop = page.getByRole("button", { name: "Loop" });
  await loop.click();
  await expect(loop).toHaveAttribute("aria-pressed", "true");
  const canvas = await timeline(page).locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.click(canvas.x + canvas.width * 0.72, canvas.y + 10);
  await page.getByRole("button", { name: "Play" }).click();
  const readTime = () => {
    return page.evaluate(() => {
      const media = document.querySelector("audio, video");
      return media instanceof HTMLMediaElement ? media.currentTime : -1;
    });
  };
  await expect.poll(readTime, { timeout: 4000 }).toBeLessThan(1);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("skipping keeps working in a hidden tab", async ({ page }) => {
  // A hidden tab: no animation frames, and the page reports itself hidden.
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
    Object.defineProperty(document, "hidden", { get: () => true });
  });
  await openFixture(page);
  const name = (await silences(page).first().getAttribute("aria-label")) ?? "";
  const [start = "", end = ""] = name.match(/\d\d:\d\d:\d\d:\d\d/g) ?? [];
  const toSeconds = (timecode: string) => {
    const [, , seconds = 0, frames = 0] = timecode.split(":").map(Number);
    return seconds + frames / 100;
  };
  await page.getByRole("button", { name: "Skip silences" }).click();
  await page.getByRole("button", { name: "Play" }).click();
  const samples = await page.evaluate(async () => {
    const media = document.querySelector("audio, video");
    const times: number[] = [];
    if (!(media instanceof HTMLMediaElement)) return times;
    for (let index = 0; index < 60; index += 1) {
      times.push(media.currentTime);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    return times;
  });
  // Time updates come about every 250 ms, so allow that much overshoot.
  const [silenceStart, silenceEnd] = [toSeconds(start), toSeconds(end)];
  const inside = samples.filter((time) => {
    return time > silenceStart + 0.35 && time < silenceEnd - 0.1;
  });
  expect(samples.at(-1) ?? 0).toBeGreaterThan(silenceEnd);
  expect(inside).toEqual([]);
});
