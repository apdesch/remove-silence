import createSpeechFilter from "./createSpeechFilter";

const filterBelowSpeech = (samples: Float32Array, sampleRate: number) => {
  return createSpeechFilter(sampleRate)(samples);
};

export default filterBelowSpeech;
