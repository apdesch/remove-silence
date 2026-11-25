import { describe, expect, it } from "vitest";
import nextShuttleRate from "@/lib/tape/nextShuttleRate";

describe("nextShuttleRate", () => {
  it("starts at 1× from stopped", () => {
    expect(nextShuttleRate(0, "reverse")).toBe(-1);
    expect(nextShuttleRate(0, "forward")).toBe(1);
  });

  it("doubles each press the same way, up to 4×", () => {
    expect(nextShuttleRate(-1, "reverse")).toBe(-2);
    expect(nextShuttleRate(-2, "reverse")).toBe(-4);
    expect(nextShuttleRate(-4, "reverse")).toBe(-4);
    expect(nextShuttleRate(2, "forward")).toBe(4);
  });

  it("turns round at 1× from the other direction", () => {
    expect(nextShuttleRate(4, "reverse")).toBe(-1);
    expect(nextShuttleRate(-2, "forward")).toBe(1);
  });
});
