const readDuration = (duration?: string) => {
  const seconds = Number(duration);
  const isUsable = seconds > 0 && Number.isFinite(seconds);
  if (!isUsable) return null;
  return seconds;
};

export default readDuration;
