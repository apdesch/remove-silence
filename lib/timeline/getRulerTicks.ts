type RulerTick = { frame: number; isMajor: boolean };
type RulerView = {
  timebase: number;
  pixelsPerFrame: number;
  firstFrame: number;
  lastFrame: number;
};

const minimumLabelGap = 96;
const minimumTickGap = 8;
const frameSteps = [1, 2, 5, 10];
const secondSteps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];

// Major steps are whole frames or whole timecode seconds (timebase frames),
// so every labelled tick lands exactly on a frame and its label.
const chooseMajorStep = (timebase: number, pixelsPerFrame: number) => {
  const seconds = secondSteps.map((step) => step * timebase);
  const steps = [...frameSteps.filter((step) => step < timebase), ...seconds];
  const fitting = steps.find((step) => {
    return step * pixelsPerFrame >= minimumLabelGap;
  });
  return fitting ?? steps[steps.length - 1] ?? timebase;
};

const chooseMinorStep = (majorStep: number, pixelsPerFrame: number) => {
  const divisions = [10, 5, 2].filter((parts) => majorStep % parts === 0);
  const fitting = divisions.find((parts) => {
    return (majorStep / parts) * pixelsPerFrame >= minimumTickGap;
  });
  return fitting ? majorStep / fitting : majorStep;
};

// The ticks between two frames, densest that still leaves room for labels.
const getRulerTicks = (view: RulerView): readonly RulerTick[] => {
  const { timebase, pixelsPerFrame, firstFrame, lastFrame } = view;
  if (!(pixelsPerFrame > 0) || !(timebase > 0)) return [];
  const majorStep = chooseMajorStep(timebase, pixelsPerFrame);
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
