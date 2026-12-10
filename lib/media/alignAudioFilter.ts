// The ffmpeg filter that lines the audio up with the first frame: silence
// before audio that starts after it, or none of the sound from before it.
// Null when they start together. The samples are stamped again by their
// count, so nothing downstream sees the gap.
const alignAudioFilter = (offsetSamples: number) => {
  if (offsetSamples === 0) return null;
  const align = offsetSamples > 0
    ? `adelay=delays=${offsetSamples}S:all=1`
    : `atrim=start_sample=${-offsetSamples}`;
  return `${align},asetpts=N/SR/TB`;
};

export default alignAudioFilter;
