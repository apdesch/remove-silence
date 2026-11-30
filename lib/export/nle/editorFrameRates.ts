import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type EditorFrameRate = Readonly<{
  id: string;
  label: string;
  rate: FrameRate;
  isDropFrame: boolean;
}>;

const rate = (numerator: number, denominator: number): EditorFrameRate => {
  const label = String(Math.round((numerator / denominator) * 1000) / 1000);
  const frameRate = { numerator, denominator };
  return {
    id: label,
    label,
    rate: frameRate,
    isDropFrame: false,
  };
};

// The default: the most common rate for video work.
const ntsc = rate(30000, 1001);

// The timeline rates an audio file can go to an editor at.
const options: readonly EditorFrameRate[] = [
  rate(24000, 1001),
  rate(24, 1),
  rate(25, 1),
  ntsc,
  rate(30, 1),
  rate(50, 1),
  rate(60, 1),
];

const editorFrameRates = { fallback: ntsc, options };

export type { EditorFrameRate };
export default editorFrameRates;
