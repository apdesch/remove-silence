import { describe, expect, it } from "vitest";

import resetBinding from "@/lib/shortcuts/resetBinding";

describe("resetBinding", () => {
  it("drops only that action's change", () => {
    const overrides = { splitAtPlayhead: ["S"], toggleSkipPreview: [] };
    expect(resetBinding(overrides, "splitAtPlayhead")).toEqual({
      toggleSkipPreview: [],
    });
  });
});
