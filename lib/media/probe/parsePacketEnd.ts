const readField = (line: string, field: string) => {
  const value = new RegExp(`(?:^|\\|)${field}=(-?[\\d.]+)`).exec(line)?.[1];
  return value === undefined ? null : Number(value);
};

const readEnd = (line: string) => {
  const start = readField(line, "pts_time");
  return start === null ? 0 : start + (readField(line, "duration_time") ?? 0);
};

// ffprobe's compact output, one packet per line:
// "pts_time=0.040000|duration_time=0.020000". Null when none ends after 0.
const parsePacketEnd = (text: string) => {
  const end = text.split("\n").reduce((latest, line) => {
    return Math.max(latest, readEnd(line));
  }, 0);
  return end > 0 ? end : null;
};

export default parsePacketEnd;
