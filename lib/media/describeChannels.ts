const describeChannels = (channels: number) => {
  if (channels === 2) return "Stereo";
  if (channels > 2) return `${channels} ch · shown mixed`;
  return "Mono";
};

export default describeChannels;
