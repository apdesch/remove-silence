import { describe, expect, it } from "vitest";

import getComboLabelParts from "@/lib/shortcuts/getComboLabelParts";

describe("getComboLabelParts", () => {
  it("labels modifiers for each platform", () => {
    expect(getComboLabelParts("Ctrl+Shift+Z", "other")).toEqual([
      "Ctrl",
      "Shift",
      "Z",
    ]);
    expect(getComboLabelParts("Meta+Shift+Z", "mac")).toEqual(["⇧", "⌘", "Z"]);
  });

  it("shows symbols and arrows instead of key codes", () => {
    expect(getComboLabelParts("Shift+BracketLeft", "other")).toEqual([
      "Shift",
      "[",
    ]);
    expect(getComboLabelParts("ArrowUp", "mac")).toEqual(["↑"]);
  });

  it("returns no parts for an invalid combo", () => {
    expect(getComboLabelParts("Ctrl+", "other")).toEqual([]);
  });
});
