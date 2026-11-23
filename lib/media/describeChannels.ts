// The badge on the timeline track. Beyond two channels the waveform shows
// their mix, and the badge says so.
const describeChannels = (channels: number) => {
  if (channels === 2) return "Stereo";
  if (channels > 2) return `${channels} ch · shown mixed`;
  return "Mono";
};

export default describeChannels;
