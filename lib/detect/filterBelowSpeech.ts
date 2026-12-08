const cutoffHz = 80;
// A Butterworth's Q: the flattest pass band, with no bump at the cutoff.
const quality = Math.SQRT1_2;

// The Audio EQ Cookbook's high-pass biquad, divided through by a0.
const coefficientsFor = (sampleRate: number) => {
  const omega = (2 * Math.PI * cutoffHz) / sampleRate;
  const alpha = Math.sin(omega) / (2 * quality);
  const cosine = Math.cos(omega);
  const a0 = 1 + alpha;
  return {
    b0: (1 + cosine) / 2 / a0,
    b1: -(1 + cosine) / a0,
    b2: (1 + cosine) / 2 / a0,
    a1: (-2 * cosine) / a0,
    a2: (1 - alpha) / a0,
  };
};

// Detection listens for speech, so rumble, hum and infrasound below the
// lowest voices can't hold a silence open (DECISIONS #128).
const filterBelowSpeech = (samples: Float32Array, sampleRate: number) => {
  if (!(sampleRate > 2 * cutoffHz)) return samples;
  const { b0, b1, b2, a1, a2 } = coefficientsFor(sampleRate);
  const output = new Float32Array(samples.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let index = 0; index < samples.length; index += 1) {
    const x0 = samples[index] ?? 0;
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    output[index] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }
  return output;
};

export default filterBelowSpeech;
