import advanceTape from "@/lib/tape/advanceTape";
import handleTapeMessage, {
  type TapeChunk,
  type TapeReply,
  type TapeRequest,
  type TapeState,
} from "@/lib/tape/handleTapeMessage";
import initialTapeState from "@/lib/tape/initialTapeState";
import readSample from "@/lib/tape/readSample";
import tapeStep from "@/lib/tape/tapeStep";

type ProcessorPort = {
  onmessage: ((event: MessageEvent<TapeRequest>) => void) | null;
  postMessage: (reply: TapeReply) => void;
};
type ProcessorBase = { readonly port: ProcessorPort };
type ProcessorType = new () => ProcessorBase;
type WorkletScope = Readonly<{
  AudioWorkletProcessor: ProcessorType;
  registerProcessor: (name: string, processor: ProcessorType) => void;
  sampleRate: number;
}>;
type Output = readonly Float32Array[];

// The project's TypeScript lib types globalThis as a window, not a worklet.
// eslint-disable-next-line @typescript-eslint/consistent-type-assertions
const scope = globalThis as unknown as WorkletScope;
const blocksPerReport = 12;

const findChunk = (chunks: Iterable<TapeChunk>, position: number) => {
  for (const chunk of chunks) {
    const offset = position - chunk.start;
    if (offset >= 0 && offset < chunk.left.length) return chunk;
  }
  return null;
};

// Writing into the output arrays is how a worklet hands over its sound;
// a fresh array every block would make garbage on the audio thread.
const renderBlock = (from: TapeState, to: TapeState, output: Output) => {
  const [left] = output;
  if (!left) return;
  const right = output[1] ?? left;
  const step = tapeStep(from.rate, scope.sampleRate);
  const chunks = [...from.chunks.values()];
  for (let index = 0; index < left.length; index += 1) {
    const position = from.position + step * index;
    const chunk = findChunk(chunks, position);
    const gain = from.gain + ((to.gain - from.gain) * index) / left.length;
    const offset = position - (chunk?.start ?? 0);
    left[index] = chunk ? readSample(chunk.left, offset) * gain : 0;
    right[index] = chunk ? readSample(chunk.right, offset) * gain : 0;
  }
};

const report = (port: ProcessorPort, state: TapeState, blocks: number) => {
  if (blocks % blocksPerReport !== 0) return;
  port.postMessage({
    type: "position",
    position: state.position,
    rate: state.rate,
  });
};

const startTapeWorklet = () => {
  let state = initialTapeState;
  let blocks = 0;
  const receive = (port: ProcessorPort) => {
    return (event: MessageEvent<TapeRequest>) => {
      const result = handleTapeMessage(state, event.data);
      state = result.state;
      if (result.reply) port.postMessage(result.reply);
    };
  };
  const render = (port: ProcessorPort, output: Output) => {
    if (!state.isPlaying) return;
    const frames = output[0]?.length ?? 0;
    const advanced = advanceTape(state, frames, scope.sampleRate);
    renderBlock(state, advanced.state, output);
    state = advanced.state;
    blocks += 1;
    const { position } = state;
    if (advanced.isDone) port.postMessage({ type: "stopped", position });
    else report(port, state, blocks);
  };
  // registerProcessor only takes a class that extends AudioWorkletProcessor,
  // and a class needs a constructor method.
  // eslint-disable-next-line no-restricted-syntax
  class TapeProcessor extends scope.AudioWorkletProcessor {
    // eslint-disable-next-line no-restricted-syntax
    constructor() {
      super();
      this.port.onmessage = receive(this.port);
    }

    process = (_inputs: unknown, outputs: readonly Output[]) => {
      render(this.port, outputs[0] ?? []);
      return true;
    };
  }
  scope.registerProcessor("tape", TapeProcessor);
};

startTapeWorklet();
