import type { TapeReply } from "@/lib/tape/handleTapeMessage";
import type { TapeNode } from "./openTapeNode";

import openTapeNode from "./openTapeNode";

type TapeConnection = Readonly<{
  open: () => Promise<MessagePort>;
  close: () => void;
  port: () => MessagePort | null;
  setLevel: (level: number) => void;
}>;

type OnReply = (reply: TapeReply) => void;

const setGain = (gain: GainNode, level: number) => {
  gain.gain.setValueAtTime(level, gain.context.currentTime);
};

// The level set before the graph opens is applied when it does.
const createGainLevel = () => {
  let level = 1;
  return {
    applyTo: (gain: GainNode) => setGain(gain, level),
    set: (next: number, opened: Promise<TapeNode> | null) => {
      level = next;
      void opened?.then(({ gain }) => setGain(gain, next));
    },
  };
};

const disconnect = ({ node, gain }: TapeNode) => {
  node.disconnect();
  gain.disconnect();
};

// The audio graph opens on first use and is reused after; every open also
// resumes the context, which browsers suspend until a user gesture.
// Closing disconnects this tape's nodes only: the context is shared.
const createTapeConnection = (onReply: OnReply): TapeConnection => {
  let opened: Promise<TapeNode> | null = null;
  let port: MessagePort | null = null;
  const gainLevel = createGainLevel();
  const open = async () => {
    opened ??= openTapeNode(onReply);
    const { context, node, gain } = await opened;
    gainLevel.applyTo(gain);
    await context.resume();
    port = node.port;
    return node.port;
  };
  return {
    open,
    close: () => void opened?.then(disconnect),
    port: () => port,
    setLevel: (level) => gainLevel.set(level, opened),
  };
};

export type { TapeConnection };
export default createTapeConnection;
