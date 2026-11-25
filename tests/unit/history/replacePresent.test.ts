import { describe, expect, it } from "vitest";
import replacePresent from "@/lib/history/replacePresent";
import createHistory from "@/lib/history/createHistory";

describe("replacePresent", () => {
  it("changes the present without adding an undo step", () => {
    const history = replacePresent(createHistory(1), 2);
    expect(history).toEqual({ past: [], present: 2, future: [] });
  });
});
