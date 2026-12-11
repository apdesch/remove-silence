// Network chunks split anywhere, even inside a sample or between a stereo
// pair's two sides, so the bytes of a partial frame wait for the next one.
const createSampleReader = (channels: number) => {
  const frameBytes = Float32Array.BYTES_PER_ELEMENT * Math.max(1, channels);
  let leftover = new Uint8Array(0);
  return (bytes: Uint8Array) => {
    const joined = new Uint8Array(leftover.length + bytes.length);
    joined.set(leftover);
    joined.set(bytes, leftover.length);
    const whole = joined.length - (joined.length % frameBytes);
    leftover = joined.slice(whole);
    return new Float32Array(joined.buffer, 0, whole / 4);
  };
};

export default createSampleReader;
