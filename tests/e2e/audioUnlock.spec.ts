import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

import openFixture from "./openFixture";

// Counts every audio context the page makes.
const countAudioContexts = async (page: Page) => {
  await page.addInitScript(() => {
    Reflect.set(window, "audioContextCount", 0);
    window.AudioContext = new Proxy(window.AudioContext, {
      construct: (target, args, newTarget) => {
        const count = Number(Reflect.get(window, "audioContextCount"));
        Reflect.set(window, "audioContextCount", count + 1);
        return Reflect.construct(target, args, newTarget);
      },
    });
  });
  return () => page.evaluate(() => Reflect.get(window, "audioContextCount"));
};

const readContextState = (page: Page) => {
  return page.evaluate(() => {
    const shared: unknown = Reflect.get(
      globalThis,
      Symbol.for("remove-silence.audioContext"),
    );
    const isShared = typeof shared === "object" && shared !== null;
    const context = isShared ? Reflect.get(shared, "context") : null;
    return context instanceof AudioContext ? context.state : "missing";
  });
};

test("the first click unlocks one audio context the tapes share", async ({
  page,
}) => {
  const readCount = await countAudioContexts(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("banner").getByText("tone-silence.wav").click();
  await expect.poll(() => readContextState(page)).toBe("running");
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.move(canvas.x + canvas.width * 0.3, canvas.y + 10);
  await page.mouse.down();
  await page.mouse.move(canvas.x + canvas.width * 0.5, canvas.y + 10);
  await page.mouse.up();
  await page.keyboard.press("j");
  await page.keyboard.press("k");
  await expect.poll(readCount).toBe(1);
});

test("without AudioWorklet (plain http) the tapes stay quiet", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(BaseAudioContext.prototype, "audioWorklet", {
      get: () => undefined,
    });
  });
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("banner").getByText("tone-silence.wav").click();
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").first().boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  await page.mouse.move(canvas.x + canvas.width * 0.3, canvas.y + 10);
  await page.mouse.down();
  await page.mouse.move(canvas.x + canvas.width * 0.5, canvas.y + 10);
  await page.mouse.up();
  await page.keyboard.press("j");
  // A deliberate window: no error should appear, with no event to wait on.
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
});
