import { Readable } from "node:stream";

const toResponseBody = (stream: Readable): ReadableStream<Uint8Array> => {
  // Node and the DOM each declare their own ReadableStream type for the same
  // object, so the conversion needs one assertion.
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return Readable.toWeb(stream) as ReadableStream<Uint8Array>;
};

export default toResponseBody;
