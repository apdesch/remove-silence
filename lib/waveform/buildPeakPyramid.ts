import type { PeakLevel } from "./createPeakBuilder";

import createPeakBuilder from "./createPeakBuilder";

const buildPeakPyramid = (samples: Float32Array) => {
  const builder = createPeakBuilder();
  builder.push(samples);
  return builder.finish();
};

export type { PeakLevel };
export default buildPeakPyramid;
