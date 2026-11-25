import type { TapeReply } from "@/lib/tape/handleTapeMessage";

type TapeNode = Readonly<{ context: AudioContext; node: AudioWorkletNode }>;

// Built by `pnpm worklet` (scripts/buildWorklet.ts) from workers/.
const workletUrl = "/worklets/tape.js";

// Opened on the first J press, a user gesture, which browsers require
// before an audio context may play.
const openTapeNode = async (
  onReply: (reply: TapeReply) => void,
): Promise<TapeNode> => {
  const context = new AudioContext();
  await context.audioWorklet.addModule(workletUrl);
  const node = new AudioWorkletNode(context, "tape", {
    numberOfInputs: 0,
    outputChannelCount: [2],
  });
  node.port.addEventListener("message", (event: MessageEvent<TapeReply>) => {
    onReply(event.data);
  });
  node.port.start();
  node.connect(context.destination);
  return { context, node };
};

export type { TapeNode };
export default openTapeNode;
