import type { TapeReply } from "@/lib/tape/handleTapeMessage";
import openTapeNode, { type TapeNode } from "./openTapeNode";

type TapeConnection = Readonly<{
  open: () => Promise<MessagePort>;
  close: () => void;
  port: () => MessagePort | null;
}>;

// The audio graph opens on first use and is reused after; every open also
// resumes the context, which browsers suspend until a user gesture.
const createTapeConnection = (
  onReply: (reply: TapeReply) => void,
): TapeConnection => {
  let opened: Promise<TapeNode> | null = null;
  let port: MessagePort | null = null;

  const open = async () => {
    opened ??= openTapeNode(onReply);
    const { context, node } = await opened;
    await context.resume();
    port = node.port;
    return node.port;
  };

  const close = () => {
    void opened?.then(({ context }) => context.close());
  };

  return { open, close, port: () => port };
};

export type { TapeConnection };
export default createTapeConnection;
