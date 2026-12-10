import type { MeterChannel } from "@/lib/meter/silentChannel";
import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";
import type { TapeClock } from "@/components/player/tape/createTapeClock";
import type { MeterColors } from "./paintMeter";

import analysisSampleRate from "@/lib/analysis/analysisSampleRate";
import findMeterPeaks from "@/lib/meter/findMeterPeaks";
import followScrub from "@/lib/meter/followScrub";
import isMeterAtRest from "@/lib/meter/isMeterAtRest";
import readPeakDecibels from "@/lib/meter/readPeakDecibels";
import settleMeter from "@/lib/meter/settleMeter";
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
  isScrubbing: () => boolean;
  isStepping: () => boolean;
  // Changes when the theme does, so the colors are read again.
  themeKey: string;
}>;

type MeterSource = Readonly<{
  media: HTMLMediaElement;
  clock: TapeClock | null;
  read: () => MeterSettings;
}>;

type MeterEngine = Readonly<{ start: () => void; stop: () => void }>;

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
  // Where a held drag last heard audio; null when nothing is held.
  heardSeconds: number | null;
  lastFrame: number;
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

const isMediaPlaying = (source: MeterSource) => {
  return source.read().isPlaying || isTapeRunning(source);
};

type Hearing = Readonly<{
  isSettling: boolean;
  isHeard: boolean;
  // Where this frame's audio starts, for findMeterPeaks.
  fromSeconds: number | null;
  heardSeconds: number | null;
}>;

// Stopped, the meter hears nothing, so the bars fall to the floor and the
// peak hold clears.
const settling: Hearing = {
  isSettling: true,
  isHeard: false,
  fromSeconds: null,
  heardSeconds: null,
};

// Playing, it hears everything since the last frame.
const playingFrom = (fromSeconds: number | null): Hearing => {
  return {
    isSettling: false,
    isHeard: true,
    fromSeconds,
    heardSeconds: null,
  };
};

// What the meter hears this frame; with a drag held, only the audio it
// moves on to (DECISIONS #127).
const readHearing = (
  state: EngineState,
  source: MeterSource,
  seconds: number,
): Hearing => {
  const { isScrubbing, isStepping, frameSeconds } = source.read();
  if (isMediaPlaying(source)) return playingFrom(state.previousSeconds);
  if (isStepping()) return playingFrom(null);
  if (!isScrubbing()) return settling;
  const scrub = followScrub(state.heardSeconds, seconds, frameSeconds);
  return { isSettling: false, ...scrub, fromSeconds: state.heardSeconds };
};

type Moment = Readonly<{ now: number; hearing: Hearing }>;

const readChannels = (
  state: EngineState,
  source: MeterSource,
  { now, hearing }: Moment,
) => {
  const { lanes, frameSeconds, durationSeconds } = source.read();
  const seconds = readSeconds(source);
  const time = { now, elapsed: now - state.lastFrame };
  return toBarLanes(lanes).map((lane, index) => {
    const last = state.channels[index] ?? silentChannel;
    if (hearing.isSettling) return settleMeter(last, time);
    const level = lane[0];
    if (!level) return last;
    if (!hearing.isHeard) return stepMeter(last, silentChannel.level, time);
    const span = findMeterPeaks({
      previousSeconds: hearing.fromSeconds,
      seconds,
      frameSeconds,
      durationSeconds,
      peaksPerSecond: analysisSampleRate / level.samplesPerPeak,
    });
    const peak = readPeakDecibels(level, span.from, span.to);
    const start = span.isSeek ? silentChannel : last;
    return stepMeter(start, peak, time);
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
    heardSeconds: null,
    lastFrame: now,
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
// plays, or the tape (J) does, and until the bars are still, then stops
// until started again. Nothing in React re-renders per frame.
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
    if (settings.themeKey !== state.colorKey) {
      state.colors = readColors(canvas);
      state.colorKey = settings.themeKey;
    }
    const hearing = readHearing(state, source, seconds);
    state.channels = readChannels(state, source, { now, hearing });
    state.heardSeconds = hearing.heardSeconds;
    state.previousSeconds = seconds;
    state.lastFrame = now;
    paintMeter(context, state.colors, toScene(state, settings, now));
    if (hearing.isHeard) return true;
    return !isMeterAtRest(state.channels, now);
  };
  const loop = createFrameLoop(onFrame);
  const stop = () => Object.assign(state, { isStopped: true });
  return { start: loop.start, stop };
};

export type { MeterSettings };
export default createMeterEngine;
