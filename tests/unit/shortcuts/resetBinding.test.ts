import { describe, expect, it } from "vitest";

import resetBinding from "@/lib/shortcuts/resetBinding";

describe("resetBinding", () => {
  it("drops only that action's change", () => {
    const overrides = { toggleKeep: ["S"], toggleSkipPreview: [] };
    expect(resetBinding(overrides, "toggleKeep")).toEqual({
      toggleSkipPreview: [],
    });
  });
});
