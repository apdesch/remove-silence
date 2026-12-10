type PacketTable = Readonly<{
  pts: Float64Array;
  pos: Float64Array;
  size: Uint32Array;
  isKey: Uint8Array;
  // Frames a trim hides before the first one shown.
  hiddenFrames: number;
}>;

type Packet = Readonly<{
  pts: number;
  pos: number;
  size: number;
  isKey: boolean;
  isHidden: boolean;
}>;

// ffprobe writes a missing value as "N/A".
const readNumber = (text: string | undefined) => {
  const value = Number(text);
  return text && Number.isFinite(value) ? value : null;
};

// ffprobe's compact output, one packet per line in decode order:
// "pts=0|dts=-1024|size=3152|pos=48|flags=K__". Fields are read by name,
// since ffprobe prints them in its own order.
const readPacket = (line: string): Packet | null => {
  const fields = new Map(line.split("|").map((part) => {
    const [key = "", value = ""] = part.split("=");
    return [key, value];
  }));
  const read = (key: string) => readNumber(fields.get(key));
  const pts = read("pts") ?? read("dts");
  const pos = read("pos");
  const size = read("size");
  if (pts === null || pos === null || size === null) return null;
  const flags = fields.get("flags") ?? "";
  return {
    pts,
    pos,
    size,
    isKey: flags.startsWith("K"),
    isHidden: flags.includes("D"),
  };
};

const countHidden = (packets: readonly Packet[]) => {
  const start = packets.reduce((earliest, { pts, isHidden }) => {
    return isHidden ? earliest : Math.min(earliest, pts);
  }, Infinity);
  return packets.filter(({ pts }) => pts < start).length;
};

const toTable = (packets: readonly Packet[]): PacketTable => ({
  pts: Float64Array.from(packets, (packet) => packet.pts),
  pos: Float64Array.from(packets, (packet) => packet.pos),
  size: Uint32Array.from(packets, (packet) => packet.size),
  isKey: Uint8Array.from(packets, (packet) => Number(packet.isKey)),
  hiddenFrames: countHidden(packets),
});

// Null when any packet lacks a byte position (or a time): then packets
// can't be fetched from the file, and reverse video falls back to
// stepping the element.
const parsePacketLines = (text: string): PacketTable | null => {
  const lines = text.split("\n").filter((line) => line.trim() !== "");
  const packets = lines.map(readPacket);
  const known = packets.filter((packet) => packet !== null);
  if (known.length === 0 || known.length < packets.length) return null;
  return toTable(known);
};

export type { PacketTable };
export default parsePacketLines;
