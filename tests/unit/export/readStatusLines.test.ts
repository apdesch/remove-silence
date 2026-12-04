import { describe, expect, it } from "vitest";

import readStatusLines from "@/lib/export/readStatusLines";

describe("readStatusLines", () => {
  it("keeps a line cut off mid-read for the next read", () => {
    const first = readStatusLines('{"state":"running","progress":0.2}\n{"sta');
    expect(first).toEqual({
      last: { state: "running", progress: 0.2 },
      rest: '{"sta',
    });
    const second = readStatusLines(`${first.rest}te":"done","progress":1}\n`);
    expect(second).toEqual({ last: { state: "done", progress: 1 }, rest: "" });
  });

  it("waits when no whole line has arrived", () => {
    expect(readStatusLines('{"state":"runn')).toEqual({
      last: null,
      rest: '{"state":"runn',
    });
  });

  it("skips lines that aren't a status", () => {
    const text = '{"state":"running","progress":0.5}\nnot json\n{}\n';
    expect(readStatusLines(text).last).toEqual({
      state: "running",
      progress: 0.5,
    });
  });
});
