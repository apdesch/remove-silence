import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

import getTimebase from "@/lib/timecode/getTimebase";
import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

// Close enough to be the same rate: the tolerance isDropFrameRate uses.
const tolerance = 0.001;

// Some encoders store 29.97 as 2997/100, a hair off NTSC's 30000/1001.
// Editors know only the standard rates (Final Cut rejects other frame
// durations; Premiere's XML would call it true 30 and drift), so a rate
// that close is written as the standard one. Frame counts don't change.
const toEditorRate = (rate: FrameRate): FrameRate => {
  const timebase = getTimebase(rate);
  const exact = toFramesPerSecond(rate);
  const isNtsc = Math.abs(exact - (timebase * 1000) / 1001) < tolerance;
  if (isNtsc) return { numerator: timebase * 1000, denominator: 1001 };
  const isWhole = Math.abs(exact - timebase) < tolerance;
  return isWhole ? { numerator: timebase, denominator: 1 } : rate;
};

export default toEditorRate;
