type ShownFrames = Readonly<{ count: number; startSeconds: number | null }>;

type Packet = Readonly<{ seconds: number | null; isHidden: boolean }>;

const readPacket = (line: string): Packet => {
  const time = /pts_time=(-?[\d.]+)/.exec(line)?.[1];
  const flags = /flags=(\S+)/.exec(line)?.[1] ?? "";
  return {
    seconds: time === undefined ? null : Number(time),
    isHidden: flags.includes("D"),
  };
};

const findEarliest = (packets: readonly Packet[]) => {
  return packets.reduce<number | null>((earliest, { seconds }) => {
    if (seconds === null) return earliest;
    return Math.min(seconds, earliest ?? seconds);
  }, null);
};

// ffprobe's compact output, one video packet or decoded frame per line:
// "pts_time=0.040000|flags=K__". A clip trimmed without re-encoding keeps
// the packets before its start, flagged D (discard), for the decoder only;
// no player shows them, so they aren't frames.
const parseShownFrames = (text: string): ShownFrames | null => {
  const lines = text.split("\n").filter((line) => line.includes("pts_time="));
  const shown = lines.map(readPacket).filter(({ isHidden }) => !isHidden);
  if (shown.length === 0) return null;
  return { count: shown.length, startSeconds: findEarliest(shown) };
};

export default parseShownFrames;
