import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

type Line = Readonly<{ text: string; pauseAfter: number }>;

const sampleDirectory = "samples";
const leadingSilence = 1.2;

const lines: readonly Line[] = [
  {
    text: "Thanks for joining me today.",
    pauseAfter: 0.8,
  },
  {
    text: "So tell me how the project started.",
    pauseAfter: 1.5,
  },
  {
    text: "It started as a small tool I built for myself.",
    pauseAfter: 0.3,
  },
  {
    text: "I was cutting interviews every day and the silences took forever.",
    pauseAfter: 2.5,
  },
  {
    text: "Now it marks every pause and I just review the cuts.",
    pauseAfter: 1,
  },
  {
    text: "That saves me about an hour on every edit.",
    pauseAfter: 2,
  },
];

const runFfmpeg = (args: readonly string[]) => {
  execFileSync("ffmpeg", ["-y", "-v", "error", ...args]);
};

const hasFlite = () => {
  const filters = execFileSync("ffmpeg", ["-hide_banner", "-filters"], {
    encoding: "utf8",
  });
  return /\bflite\b/.test(filters);
};

const speechSource = (text: string, useFlite: boolean) => {
  if (useFlite) return `flite=text=${text}:voice=slt`;
  const seconds = Math.max(1, text.split(" ").length * 0.35);
  return `sine=frequency=220:sample_rate=16000:duration=${seconds}`;
};

const silenceSource = (seconds: number) => {
  return `aevalsrc=0:s=16000:d=${seconds}`;
};

const speechInputs = (useFlite: boolean) => {
  const sources = [
    silenceSource(leadingSilence),
    ...lines.flatMap(({ text, pauseAfter }) => [
      speechSource(text, useFlite),
      silenceSource(pauseAfter),
    ]),
  ];
  return sources.flatMap((source) => ["-f", "lavfi", "-i", source]);
};

const prepareInput = (index: number) => {
  const format = "aresample=48000,aformat=channel_layouts=mono";
  return `[${index}:a]${format}[a${index}]`;
};

const concatFilter = (inputCount: number) => {
  const indexes = Array.from({ length: inputCount }, (_, index) => index);
  const prepared = indexes.map(prepareInput).join(";");
  const labels = indexes.map((index) => `[a${index}]`).join("");
  return `${prepared};${labels}concat=n=${inputCount}:v=0:a=1[speech]`;
};

const makeSpeechTrack = (path: string, useFlite: boolean) => {
  const inputs = speechInputs(useFlite);
  const filter = concatFilter(inputs.length / 4);
  runFfmpeg([...inputs, "-filter_complex", filter, "-map", "[speech]", path]);
};

const makeNoisyTrack = (cleanPath: string, path: string) => {
  runFfmpeg([
    "-i",
    cleanPath,
    "-f",
    "lavfi",
    "-i",
    "anoisesrc=color=pink:amplitude=0.02:sample_rate=48000",
    "-filter_complex",
    "[0:a][1:a]amix=inputs=2:duration=first:normalize=0[mixed]",
    "-map",
    "[mixed]",
    path,
  ]);
};

type VideoSample = Readonly<{
  audioPath: string;
  path: string;
  rate: string;
  extra: readonly string[];
}>;

const makeVideo = (sample: VideoSample) => {
  const { audioPath, path, rate, extra } = sample;
  runFfmpeg([
    "-f",
    "lavfi",
    "-i",
    `testsrc2=size=1280x720:rate=${rate}`,
    "-i",
    audioPath,
    "-map",
    "0:v",
    "-map",
    "1:a",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    ...extra,
    "-shortest",
    path,
  ]);
};

const samplePath = (name: string) => join(sampleDirectory, name);

// The video samples: clean and noisy at 25 fps, and a 29.97 drop-frame file
// that starts at 01:00:00;00.
const interviewVideos = (clean: string, noisy: string): VideoSample[] => [
  {
    audioPath: clean,
    path: samplePath("interview.mp4"),
    rate: "25",
    extra: [],
  },
  {
    audioPath: noisy,
    path: samplePath("interview-noisy.mp4"),
    rate: "25",
    extra: [],
  },
  {
    audioPath: clean,
    path: samplePath("interview-2997df.mov"),
    rate: "30000/1001",
    extra: ["-timecode", "01:00:00;00"],
  },
];

const makeSamples = () => {
  const useFlite = hasFlite();
  const clean = samplePath("podcast.wav");
  const noisy = samplePath("podcast-noisy.wav");
  mkdirSync(sampleDirectory, { recursive: true });

  makeSpeechTrack(clean, useFlite);
  makeNoisyTrack(clean, noisy);
  for (const video of interviewVideos(clean, noisy)) makeVideo(video);

  const voice = useFlite ? "synthetic speech (flite)" : "tone bursts";
  console.log(`Samples written to ${sampleDirectory}/ using ${voice}.`);
};

if (import.meta.main) makeSamples();
