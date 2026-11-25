// The scrub audio is 16-bit little-endian stereo, left and right taking
// turns; the tape reads each side as floats from -1 to 1.
const decodeScrubPcm = (bytes: ArrayBuffer) => {
  const view = new DataView(bytes);
  const count = Math.floor(bytes.byteLength / 4);
  const left = new Float32Array(count);
  const right = new Float32Array(count);
  for (let sample = 0; sample < count; sample += 1) {
    left[sample] = view.getInt16(sample * 4, true) / 32_768;
    right[sample] = view.getInt16(sample * 4 + 2, true) / 32_768;
  }
  return { left, right };
};

export default decodeScrubPcm;
