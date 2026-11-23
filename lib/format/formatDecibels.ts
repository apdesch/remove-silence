import emptyValue from "./emptyValue";
import isFiniteNumber from "./isFiniteNumber";

const formatDecibels = (decibels?: number | null) => {
  if (!isFiniteNumber(decibels)) return emptyValue;
  const rounded = Math.round(decibels * 10) / 10 || 0;
  return `${rounded.toFixed(1)} dB`;
};

export default formatDecibels;
