type FullRange = Readonly<{ kind: "full" }>;
type PartialRange = Readonly<{ kind: "partial"; start: number; end: number }>;
type InvalidRange = Readonly<{ kind: "invalid" }>;
type StreamableRange = FullRange | PartialRange;
type ByteRange = StreamableRange | InvalidRange;

const full: ByteRange = { kind: "full" };
const invalid: ByteRange = { kind: "invalid" };
const rangePattern = /^bytes=(\d*)-(\d*)$/;

const toPartial = (start: number, end: number, size: number): ByteRange => {
  const lastByte = Math.min(end, size - 1);
  if (start > lastByte) return invalid;
  return { kind: "partial", start, end: lastByte };
};

const fromSuffix = (suffixLength: number, size: number) => {
  if (suffixLength === 0) return invalid;
  return toPartial(Math.max(size - suffixLength, 0), size - 1, size);
};

const readRangeText = (header: string) => {
  const match = rangePattern.exec(header.trim());
  const [, startText = "", endText = ""] = match ?? [];
  const isEmpty = startText === "" && endText === "";
  if (!match || isEmpty) return null;
  return { startText, endText };
};

const parseByteRange = (header: string | null, size: number): ByteRange => {
  if (!header) return full;
  const text = readRangeText(header);
  if (!text || size === 0) return invalid;
  if (text.startText === "") return fromSuffix(Number(text.endText), size);
  const end = text.endText === "" ? size - 1 : Number(text.endText);
  return toPartial(Number(text.startText), end, size);
};

export type { StreamableRange };
export default parseByteRange;
