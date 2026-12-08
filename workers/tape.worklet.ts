import type {
  TapeChunk,
  TapeReply,
  TapeRequest,
  TapeState,
} from "@/lib/tape/handleTapeMessage";

import advanceTape from "@/lib/tape/advanceTape";
import grainHop from "@/lib/tape/grainHop";
import handleTapeMessage from "@/lib/tape/handleTapeMessage";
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

type Channel = "left" | "right";
type ReadSample = (index: number, channel: Channel) => number;

const grainSize = grainHop * 2;

const readAt = (
  chunks: readonly TapeChunk[],
  position: number,
  channel: Channel,
) => {
  const chunk = findChunk(chunks, position);
  return chunk ? readSample(chunk[channel], position - chunk.start) : 0;
};

// A Hann window: two of them half a grain apart add up to exactly 1, so
// the overlapping grains keep an even level.
const grainWeight = (offset: number) => {
  return 0.5 - 0.5 * Math.cos((2 * Math.PI * offset) / grainSize);
};

// Faster than 1× at normal pitch: each sample mixes the two overlapping
// grains, each reading the source at 1× in the playing direction from
// where it started (advanceGrains), so speed changes but pitch doesn't.
const grainReader = (state: TapeState, chunks: readonly TapeChunk[]) => {
  const step = tapeStep(state.rate, scope.sampleRate);
  const unit = tapeStep(Math.sign(state.rate), scope.sampleRate);
  const { current, previous, age } = state.grains;
  const crossing = grainHop - age;
  const read: ReadSample = (index, channel) => {
    const isNew = index >= crossing;
    const start = isNew ? state.position + step * crossing : current;
    const before = isNew ? current : previous;
    const offset = isNew ? index - crossing : age + index;
    const late = offset + grainHop;
    const fresh = readAt(chunks, start + unit * offset, channel);
    const fading = readAt(chunks, before + unit * late, channel);
    return fresh * grainWeight(offset) + fading * grainWeight(late);
  };
  return read;
};

const directReader = (state: TapeState, chunks: readonly TapeChunk[]) => {
  const step = tapeStep(state.rate, scope.sampleRate);
  const read: ReadSample = (index, channel) => {
    return readAt(chunks, state.position + step * index, channel);
  };
  return read;
};

// At 1× (handovers stay sample-exact) or with Tape-style pitch, the tape
// reads the source directly at its rate.
const usesGrains = (state: TapeState) => {
  return !state.isTapePitch && Math.abs(state.rate) !== 1;
};

// Writing into the output arrays is how a worklet hands over its sound;
// a fresh array (or object) every sample would make garbage on the audio
// thread, so each block makes one reader and the loop only does sums.
const renderBlock = (from: TapeState, to: TapeState, output: Output) => {
  const [left] = output;
  if (!left) return;
  const right = output[1] ?? left;
  const chunks = [...from.chunks.values()];
  const makeReader = usesGrains(from) ? grainReader : directReader;
  const read = makeReader(from, chunks);
  for (let index = 0; index < left.length; index += 1) {
    const gain = from.gain + ((to.gain - from.gain) * index) / left.length;
    left[index] = read(index, "left") * gain;
    right[index] = read(index, "right") * gain;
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

// Each processor keeps its own state: tapes share one audio context, and
// so one worklet scope, so state kept outside a processor would mix the
// scrub tape's position with the reverse tape's.
const createTapeRunner = (port: ProcessorPort) => {
  let state = initialTapeState;
  let blocks = 0;
  const receive = (event: MessageEvent<TapeRequest>) => {
    const result = handleTapeMessage(state, event.data);
    state = result.state;
    if (result.reply) port.postMessage(result.reply);
  };
  const render = (output: Output) => {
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
  return { receive, render };
};

const startTapeWorklet = () => {
  // registerProcessor only takes a class that extends AudioWorkletProcessor,
  // and a class needs a constructor method.
  // eslint-disable-next-line no-restricted-syntax
  class TapeProcessor extends scope.AudioWorkletProcessor {
    readonly render: (output: Output) => void;

    // eslint-disable-next-line no-restricted-syntax
    constructor() {
      super();
      const runner = createTapeRunner(this.port);
      this.port.onmessage = runner.receive;
      this.render = runner.render;
    }

    process = (_inputs: unknown, outputs: readonly Output[]) => {
      this.render(outputs[0] ?? []);
      return true;
    };
  }
  scope.registerProcessor("tape", TapeProcessor);
};

startTapeWorklet();
