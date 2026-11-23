type StereoChannels = {
  left: Float32Array;
  right: Float32Array;
  mix: Float32Array;
};

// Interleaved stereo (L R L R …) into each side and their average. The mix
// is what detection listens to: silence means silence on both sides.
const splitStereo = (interleaved: Float32Array): StereoChannels => {
  const frames = Math.floor(interleaved.length / 2);
  const side = (offset: number) => {
    return Float32Array.from({ length: frames }, (_, frame) => {
      return interleaved[frame * 2 + offset] ?? 0;
    });
  };
  const left = side(0);
  const right = side(1);
  const mix = left.map((value, frame) => (value + (right[frame] ?? 0)) / 2);
  return { left, right, mix };
};

export default splitStereo;
