type TapeChunk = Readonly<{
  start: number;
  left: Float32Array;
  right: Float32Array;
}>;
type TapeState = Readonly<{
  isPlaying: boolean;
  isStopping: boolean;
  position: number;
  rate: number;
  targetRate: number;
  gain: number;
  totalSamples: number;
  chunks: ReadonlyMap<number, TapeChunk>;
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

// Play starts silent and fades in; stop fades out first, and the render
// loop reports "stopped" once the fade is done.
const startPlaying = (state: TapeState, request: TapePlay) => {
  const { position, rate, totalSamples } = request;
  const playing = { isPlaying: true, isStopping: false, gain: 0 };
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

const startStopping = (state: TapeState) => {
  return quiet({ ...state, isStopping: state.isPlaying });
};

const handleTapeMessage = (
  state: TapeState,
  request: TapeRequest,
): TapeResult => {
  if (request.type === "play") return startPlaying(state, request);
  if (request.type === "rate") return setRate(state, request.rate);
  if (request.type === "stop") return startStopping(state);
  return changeChunks(state, request);
};

export type { TapeChunk, TapeReply, TapeRequest, TapeState };
export default handleTapeMessage;
