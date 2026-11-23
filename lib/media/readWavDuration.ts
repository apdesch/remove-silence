const readTag = (header: Uint8Array, offset: number) => {
  return String.fromCharCode(...header.subarray(offset, offset + 4));
};

const isWav = (header: Uint8Array) => {
  if (header.length < 12) return false;
  return readTag(header, 0) === "RIFF" && readTag(header, 8) === "WAVE";
};

// Chunks follow the 12-byte RIFF header, each an id, a size and its data.
const findChunk = (header: Uint8Array, view: DataView, id: string) => {
  for (let offset = 12; offset + 8 <= header.length; ) {
    const size = view.getUint32(offset + 4, true);
    if (readTag(header, offset) === id) return { offset, size };
    offset += 8 + size + (size % 2);
  }
  return null;
};

const readBytesPerSecond = (header: Uint8Array, view: DataView) => {
  const format = findChunk(header, view, "fmt ");
  const hasRate = format !== null && format.offset + 20 <= header.length;
  if (!hasRate) return 0;
  return view.getUint32(format.offset + 16, true);
};

// Exact to the sample: the size of the audio over bytes per second.
const readWavDuration = (header: Uint8Array): number | null => {
  if (!isWav(header)) return null;
  const view = new DataView(header.buffer, header.byteOffset, header.length);
  const bytesPerSecond = readBytesPerSecond(header, view);
  const data = findChunk(header, view, "data");
  if (data === null || bytesPerSecond === 0) return null;
  return data.size / bytesPerSecond;
};

export default readWavDuration;
