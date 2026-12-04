import type { TapeReply } from "@/lib/tape/handleTapeMessage";

import readAudioContext from "./readAudioContext";

type TapeNode = Readonly<{
  context: AudioContext;
  node: AudioWorkletNode;
  gain: GainNode;
}>;

// Opened on first use, on the page's shared context, once its worklet has
// loaded.
const openTapeNode = async (
  onReply: (reply: TapeReply) => void,
): Promise<TapeNode> => {
  const { context, workletReady } = readAudioContext();
  await workletReady;
  const node = new AudioWorkletNode(context, "tape", {
    numberOfInputs: 0,
    outputChannelCount: [2],
  });
  node.port.addEventListener("message", (event: MessageEvent<TapeReply>) => {
    onReply(event.data);
  });
  node.port.start();
  // Volume and mute: playback only, so a gain before the speakers.
  const gain = new GainNode(context);
  node.connect(gain).connect(context.destination);
  return { context, node, gain };
};

export type { TapeNode };
export default openTapeNode;
