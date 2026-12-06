type StepView = Readonly<{
  timebase: number;
  pixelsPerFrame: number;
  keptStep: number;
}>;

const minimumLabelGap = 96;
// A denser step waits until its labels would sit this far apart, so a small
// resize or zoom keeps the labels it shows.
const comfortableLabelGap = minimumLabelGap * 2;
const frameSteps = [1, 2, 5, 10];
const secondSteps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];

// Whole frames or whole timecode seconds (timebase frames), so every
// labeled tick lands exactly on a frame and its label.
const listSteps = (timebase: number) => {
  const seconds = secondSteps.map((step) => step * timebase);
  return [...frameSteps.filter((step) => step < timebase), ...seconds];
};

const smallestApart = (
  steps: readonly number[],
  view: StepView,
  gap: number,
) => {
  const fitting = steps.find((step) => step * view.pixelsPerFrame >= gap);
  return fitting ?? steps.at(-1) ?? view.timebase;
};

// The ruler's labeled step in frames. With no step kept (keptStep 0), the
// smallest whose labels sit 96 px apart; with one kept, it stays until its
// labels crowd under 96 px or a step half as dense would sit 192 px apart.
const chooseRulerStep = (view: StepView) => {
  const steps = listSteps(view.timebase);
  const nearest = smallestApart(steps, view, minimumLabelGap);
  const { keptStep, pixelsPerFrame } = view;
  if (!steps.includes(keptStep)) return nearest;
  if (keptStep * pixelsPerFrame < minimumLabelGap) return nearest;
  return Math.min(keptStep, smallestApart(steps, view, comfortableLabelGap));
};

export default chooseRulerStep;
