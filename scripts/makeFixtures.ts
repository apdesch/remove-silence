import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

type Segment = Readonly<{ kind: "tone" | "silence"; seconds: number }>;
type TimeRange = Readonly<{ start: number; end: number }>;

const FIXTURE_DIRECTORY = join("tests", "fixtures", "generated");
const SAMPLE_RATE = 48_000;
const NOISE_AMPLITUDE = 0.003;
const SEGMENTS: readonly Segment[] = [
  {
    kind: "tone",
    seconds: 2
  },
  {
    kind: "silence",
    seconds: 1.5
  },
  {
    kind: "tone",
    seconds: 3
  },
  {
    kind: "silence",
    seconds: 0.4
  },
  {
    kind: "tone",
    seconds: 2
  },
  {
    kind: "silence",
    seconds: 2
  }
];

const totalSeconds = (segments: readonly Segment[]) => {
  return segments.reduce((total, segment) => total + segment.seconds, 0);
};

const silenceRanges = (segments: readonly Segment[]) => {
  return segments.flatMap((segment, index) => {
    if (segment.kind === "tone") return [];
    const start = totalSeconds(segments.slice(0, index));
    return [{
      start,
      end: start + segment.seconds
    }];
  });
};

const toneExpression = (silences: readonly TimeRange[], floor: string) => {
  const isSilent = silences
    .map(({ start, end }) => `between(t,${start},${end})`)
    .join("+");
  return `if(${isSilent},${floor},0.5*sin(2*PI*440*t))`;
};

const audioSource = (noisy: boolean) => {
  const floor = noisy ? `${NOISE_AMPLITUDE}*(2*random(0)-1)` : "0";
  const expression = toneExpression(silenceRanges(SEGMENTS), floor);
  const duration = totalSeconds(SEGMENTS);
  return `aevalsrc='${expression}':s=${SAMPLE_RATE}:d=${duration}`;
};

const videoSource = (rate: string) => {
  const duration = totalSeconds(SEGMENTS);
  return `testsrc=size=320x180:rate=${rate}:duration=${duration}`;
};

const fixturePath = (name: string) => join(FIXTURE_DIRECTORY, name);

const runFfmpeg = (args: readonly string[]) => {
  execFileSync("ffmpeg", ["-y", "-v", "error", ...args]);
};

const makeAudioFile = (name: string, noisy: boolean) => {
  runFfmpeg(["-f", "lavfi", "-i", audioSource(noisy), fixturePath(name)]);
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
    fixturePath(name)
  ]);
};

const makeFixtures = () => {
  mkdirSync(FIXTURE_DIRECTORY, { recursive: true });
  makeAudioFile("tone-silence.wav", false);
  makeAudioFile("tone-silence-noisy.wav", true);
  makeVideoFile("tone-silence.mp4", "25", []);
  const dropFrameTimecode = ["-timecode", "01:00:00;00"];
  makeVideoFile("dropframe-2997.mov", "30000/1001", dropFrameTimecode);
};

if (import.meta.main) makeFixtures();

export {
  SEGMENTS,
  fixturePath,
  makeFixtures,
  silenceRanges,
  totalSeconds
};
