import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

import fixtureDirectory from "./fixtureDirectory.ts";
import fixturePath from "./fixturePath.ts";
import fixtureSegments from "./fixtureSegments.ts";
import silenceRanges from "./silenceRanges.ts";
import totalSeconds from "./totalSeconds.ts";

type TimeRange = Readonly<{ start: number; end: number }>;

const sampleRate = 48_000;

const noiseAmplitude = 0.003;

const toneExpression = (silences: readonly TimeRange[], floor: string) => {
  const isSilent = silences
    .map(({ start, end }) => `between(t,${start},${end})`)
    .join("+");
  return `if(${isSilent},${floor},0.5*sin(2*PI*440*t))`;
};

const audioSource = (noisy: boolean) => {
  const floor = noisy ? `${noiseAmplitude}*(2*random(0)-1)` : "0";
  const expression = toneExpression(silenceRanges(fixtureSegments), floor);
  const duration = totalSeconds(fixtureSegments);
  return `aevalsrc='${expression}':s=${sampleRate}:d=${duration}`;
};

const videoSource = (rate: string) => {
  const duration = totalSeconds(fixtureSegments);
  return `testsrc=size=320x180:rate=${rate}:duration=${duration}`;
};

const runFfmpeg = (args: readonly string[]) => {
  execFileSync("ffmpeg", ["-y", "-v", "error", ...args]);
};

const makeAudioFile = (name: string, noisy: boolean) => {
  runFfmpeg(["-f", "lavfi", "-i", audioSource(noisy), fixturePath(name)]);
};

const makeStereoFile = (name: string) => {
  const args = ["-f", "lavfi", "-i", audioSource(false), "-ac", "2"];
  runFfmpeg([...args, fixturePath(name)]);
};

// Two audio tracks, the first one named, as a camera with a second mic
// records them.
const makeTwoTrackFile = (name: string) => {
  const source = ["-f", "lavfi", "-i", audioSource(false)];
  const trackName = ["-metadata:s:a:0", "handler_name=Camera mic"];
  const tracks = ["-map", "0:a", "-map", "0:a", ...trackName];
  runFfmpeg([...source, ...tracks, fixturePath(name)]);
};

const makeVideoFile = (name: string, rate: string, extraArgs: string[]) => {
  runFfmpeg([
    "-f",
    "lavfi",
    "-i",
    videoSource(rate),
    "-f",
    "lavfi",
    "-i",
    audioSource(false),
    ...extraArgs,
    "-shortest",
    fixturePath(name),
  ]);
};

// Sound that starts half a second after the picture. In H.264 4:2:0, so
// that's the only reason it needs a playback copy.
const makeLateSoundFile = (name: string) => {
  const picture = ["-f", "lavfi", "-i", videoSource("25")];
  const sound = ["-itsoffset", "0.5", "-f", "lavfi", "-i", audioSource(false)];
  runFfmpeg([...picture, ...sound, "-pix_fmt", "yuv420p", fixturePath(name)]);
};

const makeFixtures = () => {
  mkdirSync(fixtureDirectory, { recursive: true });
  makeAudioFile("tone-silence.wav", false);
  makeAudioFile("tone-silence-noisy.wav", true);
  makeAudioFile("tone-silence.mp3", false);
  makeStereoFile("tone-silence-stereo.wav");
  makeTwoTrackFile("two-tracks.m4a");
  // A keyframe every second, as phones and cameras record: ffmpeg's
  // default of one every 10 s would get a playback copy (keyframes apart).
  const eachSecond = ["-g", "25", "-sc_threshold", "0"];
  makeVideoFile("tone-silence.mp4", "25", eachSecond);
  // 4:2:0, which browsers' WebCodecs decoders accept (the default 4:4:4
  // above usually isn't).
  const decodable = ["-pix_fmt", "yuv420p", ...eachSecond];
  makeVideoFile("reverse-420.mp4", "25", decodable);
  // Keyframes 10 s apart, as some web downloads have: seeking it is slow,
  // so it plays from a playback copy made in the background.
  const sparse = ["-pix_fmt", "yuv420p", "-g", "250", "-sc_threshold", "0"];
  makeVideoFile("sparse-keyframes.mp4", "25", sparse);
  makeLateSoundFile("late-sound.mp4");
  const dropFrameTimecode = ["-timecode", "01:00:00;00", "-g", "30"];
  makeVideoFile("dropframe-2997.mov", "30000/1001", dropFrameTimecode);
  // ProRes 422 HQ with PCM, as cameras record it: Chrome loads the file but
  // shows no picture. A coarse quality keeps it under the test upload limit.
  const proresHq = [
    ...["-c:v", "prores_ks", "-profile:v", "3", "-qscale:v", "24"],
    ...["-pix_fmt", "yuv422p10le", "-c:a", "pcm_s16le"],
  ];
  makeVideoFile("prores-hq.mov", "25", proresHq);
};

if (import.meta.main) makeFixtures();

export default makeFixtures;
