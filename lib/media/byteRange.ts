type ByteRange =
  | Readonly<{ kind: "full" }>
  | Readonly<{ kind: "partial"; start: number; end: number }>
  | Readonly<{ kind: "invalid" }>;

const FULL: ByteRange = { kind: "full" };
const INVALID: ByteRange = { kind: "invalid" };
const rangePattern = /^bytes=(\d*)-(\d*)$/;

const toPartial = (start: number, end: number, size: number): ByteRange => {
  const lastByte = Math.min(end, size - 1);
  if (start > lastByte) return INVALID;
  return {
    kind: "partial",
    start,
    end: lastByte
  };
};

const fromSuffix = (suffixLength: number, size: number) => {
  if (suffixLength === 0) return INVALID;
  return toPartial(Math.max(size - suffixLength, 0), size - 1, size);
};

const readRangeText = (header: string) => {
  const match = rangePattern.exec(header.trim());
  const [, startText = "", endText = ""] = match ?? [];
  const isEmpty = startText === "" && endText === "";
  if (!match || isEmpty) return null;
  return {
    startText,
    endText
  };
};

const parseByteRange = (header: string | null, size: number): ByteRange => {
  if (!header) return FULL;
  const text = readRangeText(header);
  if (!text || size === 0) return INVALID;
  if (text.startText === "") return fromSuffix(Number(text.endText), size);
  const end = text.endText === "" ? size - 1 : Number(text.endText);
  return toPartial(Number(text.startText), end, size);
};

export type { ByteRange };
export default parseByteRange;
