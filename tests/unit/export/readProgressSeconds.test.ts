import { describe, expect, it } from "vitest";

import readProgressSeconds from "@/lib/export/readProgressSeconds";

describe("readProgressSeconds", () => {
  it("reads the last whole time in the chunk", () => {
    const text = "out_time_us=500000\nspeed=2x\nout_time_us=1250000\n";
    expect(readProgressSeconds(text)).toBe(1.25);
  });

  it("skips a cut-off line and chunks with no time", () => {
    expect(readProgressSeconds("out_time_us=1000000\nout_time_us=2")).toBe(1);
    expect(readProgressSeconds("progress=end\n")).toBeNull();
  });
});
