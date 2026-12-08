import type { Page } from "@playwright/test";

type TapeMessage = { type: string; rate?: number; target?: number };

// Records what the page tells the tape worklets (the only sign of tape
// audio a test can see) and returns a reader for them. Call before the
// page loads.
const recordTapeMessages = async (page: Page) => {
  await page.addInitScript(() => {
    const sent: { type: unknown; rate: unknown; target: unknown }[] = [];
    Object.assign(window, { tapeMessages: sent });
    const record = (message: unknown) => {
      if (typeof message !== "object" || message === null) return;
      const type = Reflect.get(message, "type");
      const rate: unknown = Reflect.get(message, "rate");
      sent.push({ type, rate, target: Reflect.get(message, "target") });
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
  return (): Promise<TapeMessage[]> => {
    return page.evaluate(() => Reflect.get(window, "tapeMessages"));
  };
};

export type { TapeMessage };
export default recordTapeMessages;
