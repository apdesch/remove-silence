import { describe, expect, it } from "vitest";

import createProcessLimit from "@/lib/server/createProcessLimit";

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createProcessLimit", () => {
  it("gives out up to max slots at once", async () => {
    const limit = createProcessLimit(2);
    const started: number[] = [];
    [1, 2, 3].forEach((job) => {
      void limit.acquire().then(() => started.push(job));
    });
    await settle();
    expect(started).toEqual([1, 2]);
  });

  it("starts the next waiting job, in order, when a slot frees", async () => {
    const limit = createProcessLimit(1);
    const first = await limit.acquire();
    const started: number[] = [];
    void limit.acquire().then(() => started.push(2));
    void limit.acquire().then(() => started.push(3));
    first();
    await settle();
    expect(started).toEqual([2]);
  });

  it("frees one slot however often a release is called", async () => {
    const limit = createProcessLimit(1);
    const first = await limit.acquire();
    const started: number[] = [];
    void limit.acquire().then(() => started.push(2));
    void limit.acquire().then(() => started.push(3));
    first();
    first();
    await settle();
    expect(started).toEqual([2]);
  });
});
