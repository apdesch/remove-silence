import { afterEach, describe, expect, it } from "vitest";

import getMediaPaths from "@/lib/server/getMediaPaths";
import isMediaId from "@/lib/server/isMediaId";
import removeMedia from "@/lib/server/removeMedia";

const created: string[] = [];

afterEach(async () => {
  await Promise.all(created.map(removeMedia));
});

describe("media ids", () => {
  it("accepts only v4 UUIDs", () => {
    expect(isMediaId("3f2b8c1e-9d4a-4b7e-8c2f-1a2b3c4d5e6f")).toBe(true);
    expect(isMediaId("../../etc")).toBe(false);
    expect(isMediaId("3F2B8C1E-9D4A-4B7E-8C2F-1A2B3C4D5E6F")).toBe(false);
    expect(isMediaId("")).toBe(false);
  });

  it("builds paths only for valid ids", () => {
    expect(getMediaPaths("../outside")).toBeNull();
    const paths = getMediaPaths("3f2b8c1e-9d4a-4b7e-8c2f-1a2b3c4d5e6f");
    expect(paths?.source).toMatch(/remove-silence-\d+\/3f2b8c1e-.+\/source$/);
  });
});
