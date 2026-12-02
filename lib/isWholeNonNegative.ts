const isWholeNonNegative = (value: number) => {
  return Number.isSafeInteger(value) && value >= 0;
};

export default isWholeNonNegative;
