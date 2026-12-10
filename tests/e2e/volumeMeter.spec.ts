import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

const meter = (page: Page) => page.getByTestId("volume-meter");

// How much of a bar is lit, read down the column at x (CSS pixels): the
// summed opacity, since the unlit zones are drawn at 13%. A tone fills far
// more than a silence. The bars span 32 to 44 px and 60 to 72 px.
const leftBar = 38;
const rightBar = 66;

// Both bars from one paint, so a playing meter can't change between them.
const litAmounts = (page: Page) => {
  return meter(page).evaluate((element, centers) => {
    if (!(element instanceof HTMLCanvasElement)) return [0, 0];
    const context = element.getContext("2d");
    const ratio = element.width / element.clientWidth;
    const top = Math.round(24 * ratio);
    const height = element.height - top - Math.round(18 * ratio);
    return centers.map((centerX) => {
      const x = Math.round(centerX * ratio);
      const image = context?.getImageData(x, top, 1, height);
      const pixels = Array.from(image?.data ?? []);
      return pixels.reduce((sum, value, index) => {
        return index % 4 === 3 ? sum + value : sum;
      }, 0);
    });
  }, [leftBar, rightBar]);
};

const litAmount = async (page: Page) => {
  const [left = 0] = await litAmounts(page);
  return left;
};

const openSettings = async (page: Page) => {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
};

test.describe("on a desktop", () => {
  test.skip(({ isMobile }) => isMobile, "phones open it as a drawer");

  test("shows stereo levels at the timeline's edge", async ({ page }) => {
    await openFixture(page, {
      name: "tone-silence-stereo.wav",
      width: 1280,
      silenceCount: 3,
    });
    const timeline = page.getByRole("region", { name: "Timeline" });
    await expect(timeline.getByTestId("volume-meter")).toBeVisible();
    const box = await meter(page).boundingBox();
    expect(box?.width).toBeCloseTo(84, 0);
  });

  test("a mono tone lights both bars, and they fall to rest on pause", async ({
    page,
  }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await expect.poll(() => litAmount(page)).toBeGreaterThan(0);
    const rest = await litAmount(page);
    await page.keyboard.press("Home");
    expect(await litAmount(page)).toBe(rest);
    await page.keyboard.press("Space");
    await expect.poll(() => litAmount(page)).toBeGreaterThan(rest * 1.5);
    const [left, right] = await litAmounts(page);
    expect(right).toBe(left);
    await page.keyboard.press("Space");
    // A stop settles to the floor within 1.5 s.
    await expect.poll(() => litAmount(page), { timeout: 3000 }).toBe(rest);
  });

  test("scrubbing through the tone lights the bars", async ({ page }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await expect.poll(() => litAmount(page)).toBeGreaterThan(0);
    const rest = await litAmount(page);
    const timeline = page.getByRole("region", { name: "Timeline" });
    const ruler = await timeline.locator("canvas").first().boundingBox();
    if (!ruler) throw new Error("the timeline is not visible");
    const y = ruler.y + 10;
    await page.mouse.move(ruler.x + 4, y);
    await page.mouse.down();
    const amounts: number[] = [];
    for (let step = 1; step <= 20; step += 1) {
      await page.mouse.move(ruler.x + 4 + step * 4, y);
      amounts.push(await litAmount(page));
    }
    expect(Math.max(...amounts)).toBeGreaterThan(rest * 1.5);
    // A hand resting on the pointer nudges it back and forth over one spot;
    // that plays nothing new, so the bars still fall to rest.
    const end = ruler.x + 84;
    await expect.poll(async () => {
      await page.mouse.move(end + 0.4, y);
      await page.mouse.move(end, y);
      return litAmount(page);
    }, { timeout: 4000 }).toBe(rest);
    await page.mouse.up();
  });

  // Every way to make sound, then stop it, in a steady tone: two equal
  // readings in a row must never leave the bars lit.
  const soundings: [string, string[], string[]][] = [
    ["a frame step", ["ArrowRight"], []],
    ["a one-second step", ["Shift+ArrowRight"], []],
    ["shuttling forward", ["l", "l"], ["k"]],
    ["shuttling slowly", ["Shift+L"], ["k"]],
    ["shuttling backward", ["Shift+ArrowRight", "j"], ["k"]],
  ];
  for (const [name, startKeys, stopKeys] of soundings) {
    test(`${name} lights the bars, which then fall`, async ({ page }) => {
      await openFixture(page, { width: 1280, silenceCount: 3 });
      await expect.poll(() => litAmount(page)).toBeGreaterThan(0);
      const rest = await litAmount(page);
      for (const key of startKeys) await page.keyboard.press(key);
      await expect.poll(() => litAmount(page), { intervals: [20] })
        .toBeGreaterThan(rest * 1.5);
      for (const key of stopKeys) await page.keyboard.press(key);
      await expect.poll(() => litAmount(page), { timeout: 4000 }).toBe(rest);
    });
  }

  // LibreWolf and Tor blur the clock, so many frames report the same time.
  test("a blurred clock still lets the bars fall", async ({ page }) => {
    await page.addInitScript(() => {
      const readClock = performance.now.bind(performance);
      performance.now = () => Math.floor(readClock() / 100) * 100;
    });
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await expect.poll(() => litAmount(page)).toBeGreaterThan(0);
    const rest = await litAmount(page);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => litAmount(page), { intervals: [20] })
      .toBeGreaterThan(rest * 1.5);
    await expect.poll(() => litAmount(page), { timeout: 4000 }).toBe(rest);
  });

  test("holding a scrub still lets the bars fall", async ({ page }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await expect.poll(() => litAmount(page)).toBeGreaterThan(0);
    const rest = await litAmount(page);
    const timeline = page.getByRole("region", { name: "Timeline" });
    const ruler = await timeline.locator("canvas").first().boundingBox();
    if (!ruler) throw new Error("the timeline is not visible");
    const y = ruler.y + 10;
    await page.mouse.move(ruler.x + 4, y);
    await page.mouse.down();
    await page.mouse.move(ruler.x + 84, y, { steps: 20 });
    await expect.poll(() => litAmount(page), { timeout: 4000 }).toBe(rest);
    await page.mouse.up();
    await expect.poll(() => litAmount(page), { timeout: 4000 }).toBe(rest);
  });

  test("muted, it dims and still measures the file", async ({ page }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await expect.poll(() => litAmount(page)).toBeGreaterThan(0);
    const rest = await litAmount(page);
    const opacity = () => meter(page).evaluate((element) => {
      return getComputedStyle(element).opacity;
    });
    await page.keyboard.press("m");
    expect(await opacity()).toBe("0.4");
    await page.keyboard.press("Home");
    await page.keyboard.press("Space");
    await expect.poll(() => litAmount(page)).toBeGreaterThan(rest * 1.5);
    await page.keyboard.press("Space");
    await page.keyboard.press("m");
    expect(await opacity()).toBe("1");
  });

  test("the setting hides it, and a reload keeps it hidden", async ({
    page,
  }) => {
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await openSettings(page);
    const item = page.getByRole("menuitemcheckbox", { name: "Volume meter" });
    await expect(item).toBeChecked();
    await item.click();
    await page.keyboard.press("Escape");
    await expect(meter(page)).toHaveCount(0);
    await openFixture(page, { width: 1280, silenceCount: 3 });
    await expect(meter(page)).toHaveCount(0);
  });
});

test.describe("on a phone", () => {
  test.skip(({ isMobile }) => !isMobile, "only phones get the slim meter");

  test("shows a slimmer meter at the timeline's edge", async ({ page }) => {
    await openFixture(page, { silenceCount: 3 });
    const timeline = page.getByRole("region", { name: "Timeline" });
    await expect(timeline.getByTestId("volume-meter")).toBeVisible();
    const box = await meter(page).boundingBox();
    expect(box?.width).toBeCloseTo(60, 0);
  });
});
