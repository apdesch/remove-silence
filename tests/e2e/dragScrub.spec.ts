import { expect, test, type Page } from "@playwright/test";
import openFixture from "./openFixture";

type TapeMessage = { type: string; rate?: number };

// Records what the page tells the tape worklets, the only sign of scrub
// audio a test can see.
const recordTapeMessages = async (page: Page) => {
  await page.addInitScript(() => {
    const sent: { type: unknown; rate: unknown }[] = [];
    Object.assign(window, { tapeMessages: sent });
    const record = (message: unknown) => {
      if (typeof message !== "object" || message === null) return;
      const type = Reflect.get(message, "type");
      sent.push({ type, rate: Reflect.get(message, "rate") });
    };
    window.AudioWorkletNode = new Proxy(window.AudioWorkletNode, {
      construct: (target, args) => {
        const node: AudioWorkletNode = Reflect.construct(target, args);
        const post = node.port.postMessage.bind(node.port);
        node.port.postMessage = (message: unknown, transfer?: unknown) => {
          record(message);
          Reflect.apply(post, node.port, [message, transfer ?? []]);
        };
        return node;
      },
    });
  });
};

const readTapeMessages = (page: Page): Promise<TapeMessage[]> => {
  return page.evaluate(() => Reflect.get(window, "tapeMessages"));
};

const dragRuler = async (page: Page) => {
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  const y = canvas.y + 10;
  await page.mouse.move(canvas.x + canvas.width * 0.3, y);
  await page.mouse.down();
  await page.waitForTimeout(400);
  await page.mouse.move(canvas.x + canvas.width * 0.6, y, { steps: 20 });
  await page.waitForTimeout(300);
  await page.mouse.up();
};

test("dragging the ruler scrubs the audio", async ({ page }) => {
  await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await dragRuler(page);
  await expect.poll(async () => {
    return (await readTapeMessages(page)).map((message) => message.type);
  }).toContain("stop");
  const messages = await readTapeMessages(page);
  expect(messages).toContainEqual({ type: "play", rate: 0 });
  const rates = messages.filter((message) => message.type === "rate");
  expect(rates.some((message) => (message.rate ?? 0) > 0.2)).toBe(true);
});

test("with Scrub audio off, a drag plays nothing", async ({ page }) => {
  await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const scrubAudio = page.getByRole("menuitemcheckbox", {
    name: "Scrub audio",
  });
  await expect(scrubAudio).toHaveAttribute("aria-checked", "true");
  await scrubAudio.click();
  await page.keyboard.press("Escape");
  await dragRuler(page);
  const types = (await readTapeMessages(page)).map((message) => message.type);
  expect(types).not.toContain("play");
});
