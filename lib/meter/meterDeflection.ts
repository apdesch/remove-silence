// IEC 60268-18 deflection, as a percent of the scale per stretch of
// decibels: more room near the top, where the decisions are.
const stretches: readonly Readonly<{
  floor: number;
  slope: number;
  base: number;
}>[] = [
  { floor: -20, slope: 2.5, base: 50 },
  { floor: -30, slope: 2, base: 30 },
  { floor: -40, slope: 1.5, base: 15 },
  { floor: -50, slope: 0.75, base: 7.5 },
  { floor: -60, slope: 0.5, base: 2.5 },
  { floor: -70, slope: 0.25, base: 0 },
];

// The share of the meter's height a level fills, from 0 to 1.
const meterDeflection = (decibels: number) => {
  const stretch = stretches.find(({ floor }) => decibels >= floor);
  if (!stretch) return 0;
  const percent = (decibels - stretch.floor) * stretch.slope + stretch.base;
  return Math.min(percent, 100) / 100;
};

export default meterDeflection;
