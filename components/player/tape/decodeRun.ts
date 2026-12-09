import type { ReverseIndex } from "@/lib/reverse/decodeVideoIndex";
import type { Run } from "@/lib/reverse/planRun";

import fitPicture from "@/lib/reverse/fitPicture";

type Size = Readonly<{ width: number; height: number }>;

type RunJob = Readonly<{
  mediaId: string;
  index: ReverseIndex;
  run: Run;
  stage: Size;
}>;

type RunPictures = ReadonlyMap<number, ImageBitmap>;
type Picture = readonly [number, ImageBitmap];

const fetchRunBytes = async (mediaId: string, run: Run) => {
  const headers = { range: `bytes=${run.byteStart}-${run.byteEnd - 1}` };
  const response = await fetch(`/api/media/${mediaId}`, { headers }).catch(
    () => null,
  );
  return response?.status === 206 ? response.arrayBuffer() : null;
};

// Each packet's bytes, sliced out of the one range that covers the run.
// Its timestamp is the frame number, which the decoder hands back on the
// frame it outputs.
const chunkAt = (job: RunJob, bytes: ArrayBuffer, packet: number) => {
  const { packets, order } = job.index;
  const offset = (packets.pos[packet] ?? 0) - job.run.byteStart;
  return new EncodedVideoChunk({
    type: packets.isKey[packet] ? "key" : "delta",
    timestamp: order.frameOfPacket[packet] ?? 0,
    data: new Uint8Array(bytes, offset, packets.size[packet] ?? 0),
  });
};

const dropFrame = (frame: VideoFrame) => {
  frame.close();
  return null;
};

// A kept frame becomes a picture the size the stage shows it; every frame
// is closed at once, since a full-size VideoFrame holds several MB of
// decoder memory.
const toPicture = async (
  frame: VideoFrame,
  job: RunJob,
): Promise<Picture | null> => {
  const frameNumber = frame.timestamp;
  if (!job.run.keptFrames.includes(frameNumber)) return dropFrame(frame);
  const source = { width: frame.displayWidth, height: frame.displayHeight };
  const box = fitPicture(source, job.stage);
  const resize = { resizeWidth: box.width, resizeHeight: box.height };
  const bitmap = await createImageBitmap(frame, resize).catch(() => null);
  frame.close();
  return bitmap ? [frameNumber, bitmap] : null;
};

const decodeLimitMilliseconds = 5000;

// Some decoders accept a config (isConfigSupported says yes) and then
// never output or fail, as Chromium does for H.264 4:4:4. Closing one that
// hasn't finished in time rejects its flush, so the caller falls back.
const feedDecoder = (
  decoder: VideoDecoder,
  job: RunJob,
  bytes: ArrayBuffer,
) => {
  decoder.configure(job.index.setup);
  const { firstPacket, lastPacket } = job.run;
  const count = lastPacket - firstPacket + 1;
  const packets = Array.from({ length: count }, (_, at) => firstPacket + at);
  for (const packet of packets) decoder.decode(chunkAt(job, bytes, packet));
  const limit = setTimeout(() => decoder.close(), decodeLimitMilliseconds);
  const flushed = decoder.flush().then(() => true, () => false);
  return flushed.finally(() => clearTimeout(limit));
};

const decodeChunks = async (job: RunJob, bytes: ArrayBuffer) => {
  const pending: Promise<Picture | null>[] = [];
  const decoder = new VideoDecoder({
    output: (frame) => pending.push(toPicture(frame, job)),
    error: () => undefined,
  });
  const isDecoded = await feedDecoder(decoder, job, bytes);
  if (decoder.state !== "closed") decoder.close();
  const pictures = await Promise.all(pending);
  const held = pictures.filter((picture) => picture !== null);
  return { isDecoded, pictures: held };
};

// Fetches a run's packets in one request and decodes them forward into
// pictures keyed by frame. Null when fetching or decoding fails, and the
// caller falls back to stepping the element.
const decodeRun = async (job: RunJob): Promise<RunPictures | null> => {
  const bytes = await fetchRunBytes(job.mediaId, job.run);
  if (!bytes) return null;

  const { isDecoded, pictures } = await decodeChunks(job, bytes);
  if (!isDecoded) {
    for (const [, bitmap] of pictures) bitmap.close();
    return null;
  }
  return new Map(pictures);
};

export type { RunPictures };
export default decodeRun;
