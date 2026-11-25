// ffprobe shows a stream's extradata as a hex dump, one line per 16 bytes:
// "00000000: 01f4 000c ffe1 0019 67f4 000c 919b 2828  ........g.....((".
// The hex groups sit between the offset and the two spaces before the text.
const parseExtradataHex = (dump: string) => {
  const hex = dump
    .split("\n")
    .map((line) => line.split(": ")[1]?.split("  ")[0] ?? "")
    .join("")
    .replaceAll(" ", "");
  const pairs = hex.match(/[0-9a-f]{2}/gi) ?? [];
  return Uint8Array.from(pairs, (pair) => Number.parseInt(pair, 16));
};

export default parseExtradataHex;
