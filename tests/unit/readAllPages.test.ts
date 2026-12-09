import { describe, expect, it } from "vitest";

import readAllPages from "@/scripts/readAllPages";

type Page = Readonly<{ items: readonly number[]; next: string | null }>;

const pages: Readonly<Record<string, Page>> = {
  start: { items: [1, 2], next: "b" },
  b: { items: [3, 4], next: "c" },
  c: { items: [5], next: null },
};

describe("readAllPages", () => {
  it("follows each cursor until the last page, keeping their order", () => {
    const cursors: (string | null)[] = [];
    const read = readAllPages(
      (cursor) => {
        cursors.push(cursor);
        return pages[cursor ?? "start"] ?? { items: [], next: null };
      },
      (page) => page.next,
    );
    expect(read.flatMap((page) => page.items)).toEqual([1, 2, 3, 4, 5]);
    expect(cursors).toEqual([null, "b", "c"]);
  });

  it("reads one page when it's the last", () => {
    const read = readAllPages(
      () => ({ items: [1], next: null }),
      (page) => page.next,
    );
    expect(read).toEqual([{ items: [1], next: null }]);
  });
});
