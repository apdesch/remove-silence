import { describe, expect, it } from "vitest";

import type { JobQueue } from "@/lib/server/createJobQueue";

import backgroundQueue from "@/lib/server/backgroundQueue";
import jobQueue from "@/lib/server/jobQueue";
import startInLane from "@/lib/server/startInLane";

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// Starts one copy in both lanes and counts the encodes.
const countRuns = async (id: string, lanes: readonly JobQueue[]) => {
  const finishers: (() => void)[] = [];
  const run = () => new Promise<boolean>((resolve) => {
    finishers.push(() => resolve(true));
  });
  for (const lane of lanes) {
    startInLane(lane, { id, run });
    await settle();
  }
  const runs = finishers.length;
  finishers.forEach((finish) => finish());
  await settle();
  return runs;
};

describe("startInLane", () => {
  it("runs a job once, whichever lane asks first", async () => {
    expect(await countRuns("a:copy", [backgroundQueue, jobQueue])).toBe(1);
    expect(await countRuns("b:copy", [jobQueue, backgroundQueue])).toBe(1);
  });

  it("starts a finished job again", async () => {
    expect(await countRuns("c:copy", [jobQueue])).toBe(1);
    expect(await countRuns("c:copy", [backgroundQueue])).toBe(1);
  });
});
