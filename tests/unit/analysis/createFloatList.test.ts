import { describe, expect, it } from "vitest";

import createFloatList from "@/lib/analysis/createFloatList";

describe("createFloatList", () => {
  it("keeps every value in order as it grows", () => {
    const list = createFloatList();
    for (let value = 0; value < 5000; value += 1) list.push(value);
    const values = list.toArray();
    expect(values).toHaveLength(5000);
    expect(values[0]).toBe(0);
    expect(values[4999]).toBe(4999);
  });

  it("is empty before any value", () => {
    expect(createFloatList().toArray()).toHaveLength(0);
  });
});
