import { describe, expect, it } from "vitest";

import glidePosition from "@/lib/tape/glidePosition";

const glide = {
  from: 1000,
  to: 2000,
  length: 0.1,
  age: 0,
};

describe("glidePosition", () => {
  it("starts at the last place", () => {
    expect(glidePosition(glide)).toBe(1000);
  });

  it("moves evenly toward the pointer", () => {
    expect(glidePosition({ ...glide, age: 0.025 })).toBe(1250);
  });

  it("stays on the pointer once the glide is over, never past it", () => {
    expect(glidePosition({ ...glide, age: 0.5 })).toBe(2000);
  });
});
