import chooseRulerStep from "./chooseRulerStep";

type RulerTick = { frame: number; isMajor: boolean };

type RulerView = {
  timebase: number;
  pixelsPerFrame: number;
  firstFrame: number;
  lastFrame: number;
  // The labeled step the ruler keeps (useRulerStep); left out, the nearest.
  majorStep?: number;
};

const minimumTickGap = 8;

const chooseMinorStep = (majorStep: number, pixelsPerFrame: number) => {
  const divisions = [10, 5, 2].filter((parts) => majorStep % parts === 0);
  const fitting = divisions.find((parts) => {
    return (majorStep / parts) * pixelsPerFrame >= minimumTickGap;
  });
  return fitting ? majorStep / fitting : majorStep;
};

const getRulerTicks = (view: RulerView): readonly RulerTick[] => {
  const { timebase, pixelsPerFrame, firstFrame, lastFrame } = view;
  if (!(pixelsPerFrame > 0) || !(timebase > 0)) return [];
  const majorStep = view.majorStep || chooseRulerStep({
    timebase,
    pixelsPerFrame,
    keptStep: 0,
  });
  const minorStep = chooseMinorStep(majorStep, pixelsPerFrame);
  const start = Math.max(0, Math.floor(firstFrame / minorStep) * minorStep);
  const count = Math.max(0, Math.floor((lastFrame - start) / minorStep) + 1);
  return Array.from({ length: count }, (_, index) => {
    const frame = start + index * minorStep;
    return { frame, isMajor: frame % majorStep === 0 };
  });
};

export type { RulerTick };
export default getRulerTicks;
