import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { ProbeStream } from "./probeSchema";

import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

import readDuration from "./readDuration";

const readWholeNumber = (text?: string) => {
  const value = Number(text);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
};

// The video track's own frame count: packets counted while probing (exact
// in every container, including WebM), then the stored count, then the
// track's length. The container's length often includes longer audio.
const countVideoFrames = (stream: ProbeStream, rate: FrameRate) => {
  const counted = readWholeNumber(stream.nb_read_packets);
  const stored = readWholeNumber(stream.nb_frames);
  const trackSeconds = readDuration(stream.duration);
  const framesPerSecond = toFramesPerSecond(rate);
  const estimated = trackSeconds && Math.round(trackSeconds * framesPerSecond);
  return counted ?? stored ?? (estimated || null);
};

export default countVideoFrames;
