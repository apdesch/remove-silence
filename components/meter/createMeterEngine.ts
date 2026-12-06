import type { MeterChannel } from "@/lib/meter/silentChannel";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import type { TapeClock } from "@/components/player/tape/createTapeClock";
import type { MeterColors } from "./paintMeter";

import findMeterPeaks from "@/lib/meter/findMeterPeaks";
import readPeakDecibels from "@/lib/meter/readPeakDecibels";
import silentChannel from "@/lib/meter/silentChannel";
import stepMeter from "@/lib/meter/stepMeter";

import createFrameLoop from "@/components/player/tape/createFrameLoop";

import paintMeter from "./paintMeter";

type MeterSettings = Readonly<{
  lanes: readonly (readonly PeakLevel[])[];
  isPlaying: boolean;
  frameSeconds: number;
  durationSeconds: number;
  thresholdDb: number;
  isCompact: boolean;
  // Changes when the theme does, so the colors are read again.
  themeKey: string;
}>;
type MeterSource = Readonly<{
  media: HTMLMediaElement;
  clock: TapeClock | null;
  read: () => MeterSettings;
}>;
type MeterEngine = Readonly<{ start: () => void; stop: () => void }>;

// Long enough after the playhead stops for a full bar to fall to the floor
// (70 dB at 20 dB in 1.7 s) and for the hold and clip light to run out.
const settleMilliseconds = 6000;

const readColors = (canvas: HTMLCanvasElement): MeterColors => {
  const style = getComputedStyle(canvas);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    zones: [read("--meter-low"), read("--meter-mid"), read("--meter-high")],
    clip: read("--meter-clip"),
    ring: read("--ring"),
    label: read("--muted-foreground"),
    unlit: read("--border"),
    font: read("--font-mono") || "monospace",
  };
};

type EngineState = {
  channels: readonly MeterChannel[];
  previousSeconds: number | null;
  lastFrame: number;
  lastMove: number;
  colors: MeterColors;
  colorKey: string;
  isStopped: boolean;
};

const readSeconds = ({ clock, media }: MeterSource) => {
  return clock?.read() ?? media.currentTime;
};

const isTapeRunning = ({ clock }: MeterSource) => {
  return (clock?.read() ?? null) !== null;
};

// One lane (a mono file, or a mix of three or more channels) drives both
// bars, as it plays through both speakers.
const toBarLanes = (lanes: readonly (readonly PeakLevel[])[]) => {
  const [only] = lanes;
  return lanes.length === 1 && only ? [only, only] : lanes;
};

const readChannels = (state: EngineState, source: MeterSource, now: number) => {
  const { lanes, frameSeconds, durationSeconds } = source.read();
  const seconds = readSeconds(source);
  const time = { now, elapsed: now - state.lastFrame };
  return toBarLanes(lanes).map((lane, index) => {
    const level = lane[0];
    if (!level) return state.channels[index] ?? silentChannel;
    const span = findMeterPeaks({
      previousSeconds: state.previousSeconds,
      seconds,
      frameSeconds,
      durationSeconds,
      peakCount: level.maximums.length,
    });
    const peak = readPeakDecibels(level, span.from, span.to);
    const last = span.isSeek ? silentChannel : state.channels[index];
    return stepMeter(last ?? silentChannel, peak, time);
  });
};

const createState = (
  canvas: HTMLCanvasElement,
  source: MeterSource,
): EngineState => {
  const now = performance.now();
  return {
    channels: [],
    previousSeconds: null,
    lastFrame: now,
    lastMove: now,
    colors: readColors(canvas),
    colorKey: source.read().themeKey,
    isStopped: false,
  };
};

const toScene = (state: EngineState, settings: MeterSettings, now: number) => {
  const { thresholdDb, isCompact } = settings;
  return {
    channels: state.channels,
    thresholdDb,
    now,
    isCompact,
  };
};

// Reads the peaks under the playhead on every animation frame while it
// moves, or the tape (J) plays, and a little after, then stops until
// started again. Nothing in React re-renders per frame.
const createMeterEngine = (
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  source: MeterSource,
): MeterEngine => {
  const state = createState(canvas, source);
  const onFrame = () => {
    if (state.isStopped) return false;
    const now = performance.now();
    const settings = source.read();
    const seconds = readSeconds(source);
    if (seconds !== state.previousSeconds) state.lastMove = now;
    if (settings.themeKey !== state.colorKey) {
      state.colors = readColors(canvas);
      state.colorKey = settings.themeKey;
    }
    state.channels = readChannels(state, source, now);
    state.previousSeconds = seconds;
    state.lastFrame = now;
    paintMeter(context, state.colors, toScene(state, settings, now));
    if (settings.isPlaying || isTapeRunning(source)) return true;
    return now - state.lastMove < settleMilliseconds;
  };
  const loop = createFrameLoop(onFrame);
  const stop = () => Object.assign(state, { isStopped: true });
  return { start: loop.start, stop };
};

export type { MeterSettings };
export default createMeterEngine;
