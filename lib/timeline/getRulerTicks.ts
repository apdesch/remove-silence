type RulerTick = { frame: number; isMajor: boolean };
type RulerView = {
  timebase: number;
  pixelsPerFrame: number;
  firstFrame: number;
  lastFrame: number;
  /** The step the ruler is currently showing, used to keep it steady while resizing. */
  currentStep?: number;
};

const minimumLabelGap = 96;
const minimumTickGap = 8;
const frameSteps = [1, 2, 5, 10];
const secondSteps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];

// Major steps are whole frames or whole timecode seconds (timebase frames),
// so every labeled tick lands exactly on a frame and its label.
// Two hysteresis thresholds keep the ruler steady while resizing:
// - a denser step is chosen only once labels would be at least 192 px apart;
// - a sparser step, as now, once they fall under 96 px;
// - between the two the current step stays.
const denseLabelGap = 192;
const sparseLabelGap = 96;

const chooseMajorStep = (
  timebase: number,
  pixelsPerFrame: number,
  currentStep?: number,
) => {
  const seconds = secondSteps.map((step) => step * timebase);
  const steps = [...frameSteps.filter((step) => step < timebase), ...seconds];
  // Denser steps: labels at least 96 px apart (the step the ruler would pick today).
  const denseStep = steps.find((step) => step * pixelsPerFrame >= sparseLabelGap);
  // Sparser steps: labels at least 192 px apart.
  const sparseStep = steps.find((step) => step * pixelsPerFrame >= denseLabelGap);

  if (!currentStep) return denseStep ?? sparseStep ?? steps[steps.length - 1] ?? timebase;

  const currentGap = currentStep * pixelsPerFrame;
  if (currentGap < sparseLabelGap) return denseStep ?? currentStep; // labels too close -> denser
  return currentStep; // between the thresholds or wide enough -> keep current (steady)
};

const chooseMinorStep = (majorStep: number, pixelsPerFrame: number) => {
  const divisions = [10, 5, 2].filter((parts) => majorStep % parts === 0);
  const fitting = divisions.find((parts) => {
    return (majorStep / parts) * pixelsPerFrame >= minimumTickGap;
  });
  return fitting ? majorStep / fitting : majorStep;
};

const getRulerTicks = (view: RulerView): readonly RulerTick[] => {
  const { timebase, pixelsPerFrame, firstFrame, lastFrame, currentStep } = view;
  if (!(pixelsPerFrame > 0) || !(timebase > 0)) return [];
  const majorStep = chooseMajorStep(timebase, pixelsPerFrame, currentStep);
  const minorStep = chooseMinorStep(majorStep, pixelsPerFrame);
  const start = Math.max(0, Math.floor(firstFrame / minorStep) * minorStep);
  const count = Math.max(0, Math.floor((lastFrame - start) / minorStep) + 1);
  return Array.from({ length: count }, (_, index) => {
    const frame = start + index * minorStep;
    return { frame, isMajor: frame % majorStep === 0 };
  });
};

export type { RulerTick };
export { chooseMajorStep };
export default getRulerTicks;
