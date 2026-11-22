import { describe, expect, it } from "vitest";
import parseByteRange from "@/lib/media/byteRange";

const partial = (start: number, end: number) => {
  return {
    kind: "partial",
    start,
    end
  };
};

describe("parseByteRange", () => {
  it("serves the whole file without a Range header", () => {
    expect(parseByteRange(null, 1000)).toEqual({ kind: "full" });
  });

  it("reads explicit, open-ended and suffix ranges", () => {
    expect(parseByteRange("bytes=0-99", 1000)).toEqual(partial(0, 99));
    expect(parseByteRange("bytes=900-", 1000)).toEqual(partial(900, 999));
    expect(parseByteRange("bytes=-100", 1000)).toEqual(partial(900, 999));
  });

  it("clamps ranges that run past the end", () => {
    expect(parseByteRange("bytes=990-5000", 1000)).toEqual(partial(990, 999));
    expect(parseByteRange("bytes=-5000", 1000)).toEqual(partial(0, 999));
  });

  it("rejects ranges it cannot satisfy", () => {
    const invalid = { kind: "invalid" };
    expect(parseByteRange("bytes=1000-", 1000)).toEqual(invalid);
    expect(parseByteRange("bytes=50-10", 1000)).toEqual(invalid);
    expect(parseByteRange("bytes=-0", 1000)).toEqual(invalid);
    expect(parseByteRange("bytes=-", 1000)).toEqual(invalid);
    expect(parseByteRange("bytes=0-1,5-6", 1000)).toEqual(invalid);
    expect(parseByteRange("items=0-1", 1000)).toEqual(invalid);
    expect(parseByteRange("bytes=0-1", 0)).toEqual(invalid);
  });
});
