import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type EditorFrameRate = Readonly<{
  id: string;
  label: string;
  rate: FrameRate;
  isDropFrame: boolean;
}>;

// The default: the most common rate for video work.
const ntscDropFrame: EditorFrameRate = {
  id: "29.97-df",
  label: "29.97 DF",
  rate: { numerator: 30000, denominator: 1001 },
  isDropFrame: true,
};

// The timeline rates an audio file can go to an editor at.
const options: readonly EditorFrameRate[] = [
  ntscDropFrame,
  {
    id: "29.97",
    label: "29.97",
    rate: { numerator: 30000, denominator: 1001 },
    isDropFrame: false,
  },
  {
    id: "23.976",
    label: "23.976",
    rate: { numerator: 24000, denominator: 1001 },
    isDropFrame: false,
  },
  {
    id: "24",
    label: "24",
    rate: { numerator: 24, denominator: 1 },
    isDropFrame: false,
  },
  {
    id: "25",
    label: "25",
    rate: { numerator: 25, denominator: 1 },
    isDropFrame: false,
  },
  {
    id: "30",
    label: "30",
    rate: { numerator: 30, denominator: 1 },
    isDropFrame: false,
  },
  {
    id: "50",
    label: "50",
    rate: { numerator: 50, denominator: 1 },
    isDropFrame: false,
  },
  {
    id: "59.94",
    label: "59.94",
    rate: { numerator: 60000, denominator: 1001 },
    isDropFrame: false,
  },
  {
    id: "60",
    label: "60",
    rate: { numerator: 60, denominator: 1 },
    isDropFrame: false,
  },
];

const editorFrameRates = { fallback: ntscDropFrame, options };

export type { EditorFrameRate };
export default editorFrameRates;
