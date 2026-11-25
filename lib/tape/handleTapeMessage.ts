type TapeChunk = Readonly<{
  start: number;
  left: Float32Array;
  right: Float32Array;
}>;
type TapeJump = Readonly<{ position: number; rate: number }>;
type TapeState = Readonly<{
  isPlaying: boolean;
  isStopping: boolean;
  position: number;
  rate: number;
  targetRate: number;
  gain: number;
  totalSamples: number;
  chunks: ReadonlyMap<number, TapeChunk>;
  jump: TapeJump | null;
  isMuted: boolean;
}>;
type TapePlay = Readonly<{
  type: "play";
  position: number;
  rate: number;
  totalSamples: number;
}>;
type TapeRequest =
  | Readonly<{ type: "load"; chunk: TapeChunk }>
  | Readonly<{ type: "drop"; starts: readonly number[] }>
  | TapePlay
  | Readonly<{ type: "rate"; rate: number }>
  | Readonly<{ type: "mute"; isMuted: boolean }>
  | Readonly<{ type: "stop" }>;
type TapeReply =
  | Readonly<{ type: "held"; starts: readonly number[] }>
  | Readonly<{ type: "position"; position: number; rate: number }>
  | Readonly<{ type: "stopped"; position: number }>;
type TapeResult = Readonly<{ state: TapeState; reply: TapeReply | null }>;

const held = (state: TapeState): TapeResult => {
  return { state, reply: { type: "held", starts: [...state.chunks.keys()] } };
};

const withChunks = (state: TapeState, chunks: Map<number, TapeChunk>) => {
  return held({ ...state, chunks });
};

const changeChunks = (state: TapeState, request: TapeRequest) => {
  const chunks = new Map(state.chunks);
  if (request.type === "load") chunks.set(request.chunk.start, request.chunk);
  const dropped = request.type === "drop" ? request.starts : [];
  for (const start of dropped) chunks.delete(start);
  return withChunks(state, chunks);
};

const quiet = (state: TapeState): TapeResult => ({ state, reply: null });

// A play while sounding (the next scrub snippet) fades out first, then
// jumps (advanceTape), so the join doesn't click.
const queueJump = (state: TapeState, request: TapePlay) => {
  const { position, rate, totalSamples } = request;
  const jump = { position, rate };
  return quiet({
    ...state,
    isStopping: true,
    totalSamples,
    jump,
  });
};

// Play starts silent and fades in; stop fades out first, and the render
// loop reports "stopped" once the fade is done.
const startPlaying = (state: TapeState, request: TapePlay) => {
  if (state.isPlaying && state.gain > 0) return queueJump(state, request);
  const { position, rate, totalSamples } = request;
  const playing = {
    isPlaying: true,
    isStopping: false,
    isMuted: false,
    gain: 0,
  };
  const motion = {
    position,
    rate,
    targetRate: rate,
    totalSamples,
  };
  return quiet({ ...state, ...playing, ...motion });
};

const setRate = (state: TapeState, rate: number) => {
  return quiet({ ...state, targetRate: rate });
};

const setMuted = (state: TapeState, isMuted: boolean) => {
  return quiet({ ...state, isMuted });
};

const startStopping = (state: TapeState) => {
  return quiet({ ...state, isStopping: state.isPlaying, jump: null });
};

const handleTapeMessage = (
  state: TapeState,
  request: TapeRequest,
): TapeResult => {
  if (request.type === "play") return startPlaying(state, request);
  if (request.type === "rate") return setRate(state, request.rate);
  if (request.type === "stop") return startStopping(state);
  if (request.type === "mute") return setMuted(state, request.isMuted);
  return changeChunks(state, request);
};

export type { TapeChunk, TapeJump, TapeReply, TapeRequest, TapeState };
export default handleTapeMessage;
