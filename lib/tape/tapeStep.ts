import tapeSampleRate from "./tapeSampleRate";

// Tape samples per output sample: the rate, scaled when the audio device
// runs at another sample rate than the tape's 48 kHz.
const tapeStep = (rate: number, contextRate: number) => {
  return (rate * tapeSampleRate) / contextRate;
};

export default tapeStep;
