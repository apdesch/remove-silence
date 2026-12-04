import { describe, expect, it } from "vitest";

import toEditorRate from "@/lib/export/nle/toEditorRate";

describe("toEditorRate", () => {
  it("writes an encoder's 2997/100 as NTSC 30000/1001", () => {
    const rate = toEditorRate({ numerator: 2997, denominator: 100 });
    expect(rate).toEqual({ numerator: 30000, denominator: 1001 });
  });

  it("writes 23.976 and 59.94 stored as decimals as NTSC rates", () => {
    const film = toEditorRate({ numerator: 23976, denominator: 1000 });
    const fast = toEditorRate({ numerator: 5994, denominator: 100 });
    expect(film).toEqual({ numerator: 24000, denominator: 1001 });
    expect(fast).toEqual({ numerator: 60000, denominator: 1001 });
  });

  it("reduces a whole rate stored as a fraction", () => {
    const rate = toEditorRate({ numerator: 2500, denominator: 100 });
    expect(rate).toEqual({ numerator: 25, denominator: 1 });
  });

  it("keeps standard rates as they are", () => {
    const ntsc = { numerator: 30000, denominator: 1001 };
    expect(toEditorRate(ntsc)).toEqual(ntsc);
    expect(toEditorRate({ numerator: 24, denominator: 1 }))
      .toEqual({ numerator: 24, denominator: 1 });
  });

  it("keeps a rate that's near no standard one", () => {
    const odd = { numerator: 15, denominator: 2 };
    expect(toEditorRate(odd)).toEqual(odd);
  });
});
