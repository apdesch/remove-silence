import type { SampleRange } from "@/lib/tape/findStepSamples";
import type { TapeReply } from "@/lib/tape/handleTapeMessage";
import type { ChunkLoader } from "./createChunkLoader";
import type { PlayState } from "./createPlayState";
import type { TapeConnection } from "./createTapeConnection";

import createChunkLoader from "./createChunkLoader";
import createPlayState from "./createPlayState";
import createTapeConnection from "./createTapeConnection";

type Tape = Readonly<{
  play: (position: number, rate: number) => Promise<boolean>;
  // Forward at normal speed, up to the range's end.
  playRange: (range: SampleRange) => Promise<boolean>;
  stop: () => Promise<number | null>;
  isPlaying: () => boolean;
  isStarting: () => boolean;
  rate: () => number;
  setRate: (rate: number) => void;
  chase: (target: number) => void;
  setMuted: (isMuted: boolean) => void;
  setLevel: (level: number) => void;
  close: () => void;
}>;

type Requests = Readonly<{
  next: () => number;
  isCurrent: (request: number) => boolean;
}>;

// Where the tape reports its motion: the shared tape clock while reversing,
// or the scrub's own clock.
type TapeMotion = Readonly<{
  run: (position: number, rate: number) => void;
}>;

type Starting = Readonly<{
  set: (rate: number) => void;
  peek: () => number | null;
  take: () => number | null;
}>;

type TapeParts = Readonly<{
  readTapePitch: () => boolean;
  loader: ChunkLoader;
  playing: PlayState;
  connection: TapeConnection;
  requests: Requests;
  clock: TapeMotion;
  starting: Starting;
}>;

type TapeSetup = Readonly<{
  mediaId: string;
  onStopped: (position: number) => void;
  clock: TapeMotion;
  readTapePitch: () => boolean;
}>;

const isMoving = (parts: TapeParts) => parts.playing.rate() !== null;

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

// A page without AudioWorklet (plain http over the LAN) can't open the
// graph: the tape then simply doesn't start, with nothing left pending.
const openPort = (parts: TapeParts) => {
  return parts.connection.open().catch(() => {
    parts.starting.take();
    return null;
  });
};

// Opens the graph and waits for the chunk under the tape, which also
// tells how long the file is.
const prepareTape = async (
  parts: TapeParts,
  position: number,
  rate: number,
) => {
  const port = await openPort(parts);
  if (!port) return { port, totalSamples: Number.NaN };
  const direction = Math.sign(rate);
  await parts.loader.loadAround(port, { position, direction });
  return { port, totalSamples: parts.loader.total() };
};

// The rate a tape still fetching its first chunk will start at: a second
// J pressed in that moment raises it instead of being lost.
const createStarting = (): Starting => {
  let rate: number | null = null;
  return {
    set: (next) => {
      rate = next;
    },
    peek: () => rate,
    take: () => {
      const taken = rate;
      rate = null;
      return taken;
    },
  };
};

type Start = Readonly<{
  position: number;
  rate: number;
  totalSamples: number;
  end?: number;
}>;

type Place = Readonly<{ position: number; rate: number; end?: number }>;

const playFrom = (parts: TapeParts, port: MessagePort, start: Start) => {
  const isTapePitch = parts.readTapePitch();
  port.postMessage({ type: "play", ...start, isTapePitch });
  parts.playing.moving(start.rate);
  parts.clock.run(start.position, start.rate);
};

const startTape = async (parts: TapeParts, place: Place) => {
  const { position, rate, end } = place;
  const request = parts.requests.next();
  parts.starting.set(rate);
  const { port, totalSamples } = await prepareTape(parts, position, rate);
  const isReady = port !== null && Number.isFinite(totalSamples);
  if (!isReady || !parts.requests.isCurrent(request)) return false;
  const startRate = parts.starting.take() ?? rate;
  playFrom(parts, port, {
    position,
    rate: startRate,
    totalSamples,
    end,
  });
  return true;
};

// The worklet eases into the new rate, so a shuttle press never clicks.
const changeRate = (parts: TapeParts, rate: number) => {
  const port = parts.connection.port();
  if (parts.starting.peek() !== null) return parts.starting.set(rate);
  if (!port || !isMoving(parts)) return;
  port.postMessage({ type: "rate", rate });
  parts.playing.moving(rate);
};

// Scrubbing: the worklet eases the tape onto the pointer's sample, and
// the chunks around it load, so a fling lands on sound.
const chasePointer = (parts: TapeParts, target: number) => {
  const port = parts.connection.port();
  if (!port || !isMoving(parts)) return;
  port.postMessage({ type: "chase", target });
  void parts.loader.loadAround(port, { position: target, direction: 0 });
};

const stopTape = (parts: TapeParts) => {
  parts.requests.next();
  parts.starting.take();
  const port = parts.connection.port();
  if (!port || !isMoving(parts)) return Promise.resolve(null);
  const stopped = parts.playing.waitForStop();
  port.postMessage({ type: "stop" });
  return stopped;
};

// Keeps the chunks and the clock moving with the tape, and passes
// "stopped" on.
const handleReply = (parts: TapeParts, reply: TapeReply) => {
  const port = parts.connection.port();
  if (reply.type === "held") parts.loader.setHeld(reply.starts);
  if (reply.type === "stopped") parts.playing.finish(reply.position);
  if (reply.type !== "position" || !port) return;
  parts.clock.run(reply.position, reply.rate);
  const place = { position: reply.position, direction: Math.sign(reply.rate) };
  void parts.loader.loadAround(port, place);
};

const createParts = (setup: TapeSetup): TapeParts => {
  const connection = createTapeConnection((reply) => {
    handleReply(parts, reply);
  });
  const parts = {
    loader: createChunkLoader(setup.mediaId),
    playing: createPlayState(setup.onStopped),
    connection,
    requests: createRequests(),
    starting: createStarting(),
    clock: setup.clock,
    readTapePitch: setup.readTapePitch,
  };
  return parts;
};

const createTape = (setup: TapeSetup): Tape => {
  const parts = createParts(setup);
  const { playing, requests, connection } = parts;
  return {
    play: (position, rate) => startTape(parts, { position, rate }),
    playRange: ({ start, end }) => {
      return startTape(parts, { position: start, rate: 1, end });
    },
    stop: () => stopTape(parts),
    isPlaying: () => isMoving(parts),
    isStarting: () => parts.starting.peek() !== null,
    rate: () => playing.rate() ?? parts.starting.peek() ?? 0,
    setRate: (rate) => changeRate(parts, rate),
    chase: (target) => chasePointer(parts, target),
    setMuted: (isMuted) => {
      connection.port()?.postMessage({ type: "mute", isMuted });
    },
    setLevel: (level) => connection.setLevel(level),
    close: () => {
      requests.next();
      connection.close();
    },
  };
};

export type { Tape, TapeMotion };
export default createTape;
