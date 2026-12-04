import { describe, expect, it } from "vitest";

import type { JobControls } from "@/lib/server/createJobQueue";

import jobQueue from "@/lib/server/jobQueue";
import streamJobProgress from "@/lib/server/streamJobProgress";

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

// A job that runs until it's canceled.
const startEndlessJob = (id: string) => {
  const seen: JobControls[] = [];
  jobQueue.start({
    id,
    run: (controls) => new Promise<boolean>((resolve) => {
      seen.push(controls);
      controls.signal.addEventListener("abort", () => resolve(false));
    }),
  });
  return seen;
};

const readLine = async (stream: ReadableStream<Uint8Array>) => {
  const { value } = await stream.getReader().read();
  return JSON.parse(new TextDecoder().decode(value));
};

describe("streamJobProgress", () => {
  it("sends the job's state as JSON lines", async () => {
    startEndlessJob("export:line");
    await settle();
    const page = new AbortController();
    const stream = streamJobProgress("export:line", page.signal);
    expect(await readLine(stream)).toEqual({ state: "running", progress: 0 });
    page.abort();
  });

  it("cancels the job when the page goes away", async () => {
    const seen = startEndlessJob("export:closed");
    await settle();
    const page = new AbortController();
    streamJobProgress("export:closed", page.signal);
    page.abort();
    await settle();
    expect(seen[0]?.signal.aborted).toBe(true);
    expect(jobQueue.status("export:closed")?.state).toBe("canceled");
  });
});
