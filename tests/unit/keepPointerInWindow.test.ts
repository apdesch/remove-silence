import { describe, expect, it } from "vitest";
import keepPointerInWindow from "@/lib/keepPointerInWindow";

describe("keepPointerInWindow", () => {
  it("leaves a pointer inside the window where it is", () => {
    const pointer = { clientX: 120, lastInsideX: 40, windowWidth: 400 };
    expect(keepPointerInWindow(pointer)).toBe(120);
  });

  it("keeps a pointer that left by the left at the left edge", () => {
    const farOff = { clientX: 65_000, lastInsideX: 12, windowWidth: 400 };
    const negative = { clientX: -80, lastInsideX: 12, windowWidth: 400 };
    expect(keepPointerInWindow(farOff)).toBe(0);
    expect(keepPointerInWindow(negative)).toBe(0);
  });

  it("keeps a pointer that left by the right at the right edge", () => {
    const pointer = { clientX: 900, lastInsideX: 390, windowWidth: 400 };
    expect(keepPointerInWindow(pointer)).toBe(400);
  });
});
