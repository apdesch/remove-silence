import { describe, expect, it } from "vitest";

import pickKeptFrame from "@/lib/reverse/pickKeptFrame";

describe("pickKeptFrame", () => {
  it("picks the frame itself when it's held", () => {
    expect(pickKeptFrame([12, 11, 10], 11)).toBe(11);
  });

  it("picks the nearest held frame when only every nth is kept", () => {
    expect(pickKeptFrame([999, 994, 989], 996)).toBe(994);
    expect(pickKeptFrame([999, 994, 989], 997)).toBe(999);
  });

  it("gives null when nothing is held", () => {
    expect(pickKeptFrame([], 3)).toBeNull();
  });
});
