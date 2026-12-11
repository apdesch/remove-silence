type ShownFrames = Readonly<{
  count: number;
  // Seconds, earliest first. A frame the file gives no time isn't listed.
  times: readonly number[];
}>;

type Packet = Readonly<{ seconds: number | null; isHidden: boolean }>;

const readPacket = (line: string): Packet => {
  const time = /pts_time=(-?[\d.]+)/.exec(line)?.[1];
  const flags = /flags=(\S+)/.exec(line)?.[1] ?? "";
  return {
    seconds: time === undefined ? null : Number(time),
    isHidden: flags.includes("D"),
  };
};

// Packets come in the order they're decoded, not shown.
const listTimes = (packets: readonly Packet[]) => {
  const times = packets.flatMap(({ seconds }) => {
    return seconds === null ? [] : [seconds];
  });
  return times.sort((first, second) => first - second);
};

// ffprobe's compact output, one video packet or decoded frame per line:
// "pts_time=0.040000|flags=K__". A clip trimmed without re-encoding keeps
// the packets before its start, flagged D (discard), for the decoder only;
// no player shows them, so they aren't frames.
const parseShownFrames = (text: string): ShownFrames | null => {
  const lines = text.split("\n").filter((line) => line.includes("pts_time="));
  const shown = lines.map(readPacket).filter(({ isHidden }) => !isHidden);
  if (shown.length === 0) return null;
  return { count: shown.length, times: listTimes(shown) };
};

export default parseShownFrames;
