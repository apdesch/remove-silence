import type { PeakLevel } from "@/lib/waveform/createPeakBuilder";

import createLevelBuilder from "@/lib/detect/createLevelBuilder";
import createSpeechFilter from "@/lib/detect/createSpeechFilter";
import createPeakBuilder from "@/lib/waveform/createPeakBuilder";

import createSampleReader from "./createSampleReader";
import splitStereo from "./splitStereo";

type LoadedAudio = Readonly<{
  durationSeconds: number;
  peaks: readonly PeakLevel[];
  lanePeaks: readonly (readonly PeakLevel[])[];
  levels: Float32Array;
}>;

type AudioLoader = Readonly<{
  push: (bytes: Uint8Array) => void;
  finish: () => LoadedAudio;
}>;

// Stereo arrives interleaved: the timeline gets a lane per side, while
// detection and the stage use their mix.
const createPeakLanes = (channels: number) => {
  const mix = createPeakBuilder();
  const isStereo = channels === 2;
  const sides = isStereo ? [createPeakBuilder(), createPeakBuilder()] : [];
  // Returns what detection hears: the mono samples, or the stereo mix.
  const push = (samples: Float32Array) => {
    if (!isStereo) {
      mix.push(samples);
      return samples;
    }
    const { left, right, mix: both } = splitStereo(samples);
    sides[0]?.push(left);
    sides[1]?.push(right);
    mix.push(both);
    return both;
  };
  const finish = () => {
    const peaks = mix.finish();
    const lanePeaks = sides.length > 0
      ? sides.map((side) => side.finish())
      : [peaks];
    return { peaks, lanePeaks };
  };
  return { push, finish };
};

// Builds the levels and peaks as the audio streams in, keeping only them,
// so a long file never sits in memory whole.
const createAudioLoader = (
  sampleRate: number,
  channels: number,
): AudioLoader => {
  const read = createSampleReader(channels);
  const lanes = createPeakLanes(channels);
  const hear = createSpeechFilter(sampleRate);
  const levels = createLevelBuilder(sampleRate);
  let frames = 0;
  const push = (bytes: Uint8Array) => {
    const mix = lanes.push(read(bytes));
    levels.push(hear(mix));
    frames += mix.length;
  };
  const finish = (): LoadedAudio => ({
    durationSeconds: sampleRate > 0 ? frames / sampleRate : 0,
    ...lanes.finish(),
    levels: levels.finish(),
  });
  return { push, finish };
};

export type { AudioLoader };
export default createAudioLoader;
