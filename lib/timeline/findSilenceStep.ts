import type { FrameRange } from "@/lib/detect/toFrameRegions";

type SilenceStep = Readonly<{
  current: number;
  previous: number | null;
  next: number | null;
}>;

const findCurrent = (silences: readonly FrameRange[], frame: number) => {
  const inside = silences.findIndex((silence) => {
    return frame >= silence.start && frame < silence.end;
  });
  if (inside >= 0) return inside;
  const ahead = silences.findIndex((silence) => silence.start > frame);
  if (ahead >= 0) return ahead;
  return silences.length - 1;
};

const findSilenceStep = (
  silences: readonly FrameRange[],
  frame: number,
): SilenceStep => {
  const before = silences.findLast((silence) => silence.start < frame);
  const after = silences.find((silence) => silence.start > frame);
  return {
    current: findCurrent(silences, frame),
    previous: before?.start ?? null,
    next: after?.start ?? null,
  };
};

export default findSilenceStep;
