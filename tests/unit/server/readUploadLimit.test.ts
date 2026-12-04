import { afterEach, describe, expect, it } from "vitest";

import readUploadLimit from "@/lib/server/readUploadLimit";
import removeMedia from "@/lib/server/removeMedia";

const created: string[] = [];

afterEach(async () => {
  await Promise.all(created.map(removeMedia));
});

describe("readUploadLimit", () => {
  it("uses a valid byte count from the environment", () => {
    expect(readUploadLimit("5000")).toBe(5000);
  });

  it("falls back to 64 GiB for missing or invalid values", () => {
    const fallback = 64 * 1024 ** 3;
    expect(readUploadLimit(undefined)).toBe(fallback);
    expect(readUploadLimit("lots")).toBe(fallback);
    expect(readUploadLimit("-1")).toBe(fallback);
  });
});
