import type { TapeReply } from "@/lib/tape/handleTapeMessage";
import createChunkLoader, { type ChunkLoader } from "./createChunkLoader";
import createPlayState, { type PlayState } from "./createPlayState";
import createTapeConnection, {
  type TapeConnection,
} from "./createTapeConnection";

type Tape = Readonly<{
  play: (position: number, rate: number) => Promise<boolean>;
  stop: () => Promise<number | null>;
  isPlaying: () => boolean;
  close: () => void;
}>;
type Requests = Readonly<{
  next: () => number;
  isCurrent: (request: number) => boolean;
}>;
type TapeParts = Readonly<{
  loader: ChunkLoader;
  playing: PlayState;
  connection: TapeConnection;
  requests: Requests;
}>;

// Each play or stop is a new request, so a stop that comes while play is
// still fetching its first chunk cancels that play.
const createRequests = (): Requests => {
  let latest = 0;
  return {
    next: () => {
      latest += 1;
      return latest;
    },
    isCurrent: (request) => request === latest,
  };
};

// Opens the graph and waits for the chunk under the tape, which also
// tells how long the file is.
const prepareTape = async (
  parts: TapeParts,
  position: number,
  rate: number,
) => {
  const port = await parts.connection.open();
  const direction = Math.sign(rate);
  await parts.loader.loadAround(port, { position, direction });
  return { port, totalSamples: parts.loader.total() };
};

const startTape = async (parts: TapeParts, position: number, rate: number) => {
  const request = parts.requests.next();
  const { port, totalSamples } = await prepareTape(parts, position, rate);
  const isCurrent = parts.requests.isCurrent(request);
  if (!isCurrent || !Number.isFinite(totalSamples)) return false;
  port.postMessage({
    type: "play",
    position,
    rate,
    totalSamples,
  });
  parts.playing.started();
  return true;
};

const stopTape = (parts: TapeParts) => {
  parts.requests.next();
  const port = parts.connection.port();
  if (!port || !parts.playing.isPlaying()) return Promise.resolve(null);
  const stopped = parts.playing.waitForStop();
  port.postMessage({ type: "stop" });
  return stopped;
};

// Keeps the chunks moving with the tape and passes "stopped" on.
const handleReply = (parts: TapeParts, reply: TapeReply) => {
  const port = parts.connection.port();
  if (reply.type === "held") parts.loader.setHeld(reply.starts);
  if (reply.type === "stopped") parts.playing.finish(reply.position);
  if (reply.type !== "position" || !port) return;
  const place = { position: reply.position, direction: Math.sign(reply.rate) };
  void parts.loader.loadAround(port, place);
};

const createParts = (
  mediaId: string,
  onStopped: (position: number) => void,
): TapeParts => {
  const connection = createTapeConnection((reply) => {
    handleReply(parts, reply);
  });
  const parts = {
    loader: createChunkLoader(mediaId),
    playing: createPlayState(onStopped),
    connection,
    requests: createRequests(),
  };
  return parts;
};

const createTape = (mediaId: string, onStopped: (at: number) => void): Tape => {
  const parts = createParts(mediaId, onStopped);
  const { playing, requests, connection } = parts;
  return {
    play: (position, rate) => startTape(parts, position, rate),
    stop: () => stopTape(parts),
    isPlaying: playing.isPlaying,
    close: () => {
      requests.next();
      connection.close();
    },
  };
};

export type { Tape };
export default createTape;
