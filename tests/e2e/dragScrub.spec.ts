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

const dragRuler = async (page: Page, from: number, to: number) => {
  const timeline = page.getByRole("region", { name: "Timeline" });
  const canvas = await timeline.locator("canvas").boundingBox();
  if (!canvas) throw new Error("timeline is not visible");
  const y = canvas.y + 10;
  await page.mouse.move(canvas.x + canvas.width * from, y);
  await page.mouse.down();
  // The first drag opens the audio and loads the scrub audio.
  await page.waitForTimeout(1500);
  // About a second of movement, so several snippets play.
  for (let step = 1; step <= 30; step += 1) {
    const x = from + ((to - from) * step) / 30;
    await page.mouse.move(canvas.x + canvas.width * x, y);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(300);
  await page.mouse.up();
};

const plays = async (page: Page) => {
  const messages = await readTapeMessages(page);
  return messages.filter((message) => message.type === "play");
};

test("dragging scrubs in normal-speed snippets, as in Resolve", async ({
  page,
}) => {
  await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await dragRuler(page, 0.3, 0.6);
  await expect.poll(async () => (await plays(page)).length).toBeGreaterThan(2);
  const forward = await plays(page);
  expect(forward.every((message) => message.rate === 1)).toBe(true);
  const loads = (await readTapeMessages(page)).filter((message) => {
    return message.type === "load";
  });
  // Each chunk is fetched once; the drag stays within a few of them.
  expect(loads.length).toBeLessThan(12);
  const types = (await readTapeMessages(page)).map((message) => message.type);
  expect(types).not.toContain("rate");
});

test("dragging backwards plays the snippets reversed", async ({ page }) => {
  await recordTapeMessages(page);
  await openFixture(page, { width: 1280, silenceCount: 3 });
  await dragRuler(page, 0.6, 0.3);
  await expect.poll(async () => {
    return (await plays(page)).map((message) => message.rate);
  }).toContain(-1);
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
  await dragRuler(page, 0.3, 0.6);
  const types = (await readTapeMessages(page)).map((message) => message.type);
  expect(types).not.toContain("play");
});
