// A positive, finite number of seconds from ffprobe's text, or null.
const readDuration = (duration?: string) => {
  const seconds = Number(duration);
  const isUsable = seconds > 0 && Number.isFinite(seconds);
  if (!isUsable) return null;
  return seconds;
};

export default readDuration;
