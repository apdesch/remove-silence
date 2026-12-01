type WavShape = Readonly<{
  name: string;
  seconds: number;
  isSilent: boolean;
}>;

const sampleRate = 48000;

const writeHeader = (buffer: Buffer, dataBytes: number) => {
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataBytes, 40);
};

// A mono 16-bit WAV of a loud 440 Hz tone, or of digital silence, made in
// the test so odd lengths need no fixture file.
const makeWav = ({ name, seconds, isSilent }: WavShape) => {
  const samples = Math.round(seconds * sampleRate);
  const buffer = Buffer.alloc(44 + samples * 2);
  writeHeader(buffer, samples * 2);
  for (let index = 0; index < samples; index += 1) {
    const wave = Math.sin((2 * Math.PI * 440 * index) / sampleRate);
    const value = isSilent ? 0 : Math.round(wave * 16000);
    buffer.writeInt16LE(value, 44 + index * 2);
  }
  return { name, mimeType: "audio/wav", buffer };
};

export default makeWav;
