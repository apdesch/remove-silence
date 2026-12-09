import { describe, expect, it } from "vitest";

import grainStart from "@/lib/tape/grainStart";

// A grain reads 2,048 samples at 1×; at its middle (1,024 in) it must be
// reading the sample the tape has reached by then.
const middleOf = (start: number, unit: number) => start + unit * 1024;
const tapeAt = (start: number, step: number) => start + step * 1024;

describe("grainStart", () => {
  it("starts where the tape is at exactly 1×", () => {
    expect(grainStart({ start: 4800, step: 1, unit: 1 }, 0)).toBe(4800);
  });

  it("starts ahead at 2× so its middle meets the tape", () => {
    const start = grainStart({ start: 4800, step: 2, unit: 1 }, 0);
    expect(start).toBe(5824);
    expect(middleOf(start, 1)).toBe(tapeAt(4800, 2));
  });

  it("starts behind at half speed so its middle meets the tape", () => {
    const start = grainStart({ start: 4800, step: 0.5, unit: 1 }, 0);
    expect(start).toBe(4288);
    expect(middleOf(start, 1)).toBe(tapeAt(4800, 0.5));
  });

  it("meets the tape going slowly backward", () => {
    const start = grainStart({ start: 4800, step: -0.25, unit: -1 }, 0);
    expect(start).toBe(5568);
    expect(middleOf(start, -1)).toBe(tapeAt(4800, -0.25));
  });

  it("starts from where the tape reached at the hop", () => {
    expect(grainStart({ start: 4800, step: 1, unit: 1 }, 24)).toBe(4824);
  });
});
