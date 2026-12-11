import { describe, expect, it } from "vitest";

import createSampleReader from "@/lib/analysis/createSampleReader";

const bytesOf = (values: readonly number[]) => {
  return new Uint8Array(Float32Array.from(values).buffer);
};

describe("createSampleReader", () => {
  it("holds a split sample until its last byte arrives", () => {
    const read = createSampleReader(1);
    const bytes = bytesOf([0.5, -0.25]);
    expect(Array.from(read(bytes.slice(0, 6)))).toEqual([0.5]);
    expect(Array.from(read(bytes.slice(6)))).toEqual([-0.25]);
  });

  it("keeps a stereo pair's two sides together", () => {
    const read = createSampleReader(2);
    const bytes = bytesOf([0.5, -0.5, 1, 0]);
    expect(Array.from(read(bytes.slice(0, 12)))).toEqual([0.5, -0.5]);
    expect(Array.from(read(bytes.slice(12)))).toEqual([1, 0]);
  });
});
