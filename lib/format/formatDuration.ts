import padTwo from "@/lib/padTwo";

import emptyValue from "./emptyValue";
import isFiniteNumber from "./isFiniteNumber";

const formatDuration = (seconds?: number | null) => {
  if (!isFiniteNumber(seconds) || seconds < 0) return emptyValue;
  const totalSeconds = Math.round(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const remainingSeconds = padTwo(totalSeconds % 60);
  if (hours > 0) return `${hours}:${padTwo(minutes)}:${remainingSeconds}`;
  return `${minutes}:${remainingSeconds}`;
};

export default formatDuration;
