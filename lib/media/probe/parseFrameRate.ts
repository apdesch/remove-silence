import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

// "30000/1001" to a frame rate, or null for anything else.
const parseFrameRate = (text?: string): FrameRate | null => {
  const match = /^(\d+)\/(\d+)$/.exec(text ?? "");
  const numerator = Number(match?.[1]);
  const denominator = Number(match?.[2]);
  if (!(numerator > 0) || !(denominator > 0)) return null;
  return { numerator, denominator };
};

export default parseFrameRate;
