import createLevelBuilder from "./createLevelBuilder";

const computeWindowLevels = (
  samples: Float32Array,
  sampleRate: number,
  windowSeconds?: number,
) => {
  const builder = createLevelBuilder(sampleRate, windowSeconds);
  builder.push(samples);
  return builder.finish();
};

export default computeWindowLevels;
