import { describe, expect, it } from "vitest";
import createCopyQueue from "@/lib/server/createCopyQueue";
import type { CopyJob } from "@/lib/server/makePlaybackCopy";

type Running = { job: CopyJob; finish: (isMade: boolean) => void };

// A fake encoder that holds each copy until the test finishes it.
const createFakeRunner = () => {
  const running: Running[] = [];
  const run = (job: CopyJob) => new Promise<boolean>((resolve) => {
    running.push({ job, finish: resolve });
  });
  const copyAt = (index: number) => {
    const copy = running[index];
    if (!copy) throw new Error(`copy ${index} never started`);
    return copy;
  };
  return { run, running, copyAt };
};

const requestFor = (id: string) => {
  return { id, sourcePath: `/m/${id}/source`, outputPath: `/m/${id}/copy` };
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createCopyQueue", () => {
  it("makes one copy at a time, in order", async () => {
    const { run, copyAt } = createFakeRunner();
    const queue = createCopyQueue(run);
    queue.start(requestFor("a"));
    queue.start(requestFor("b"));
    await settle();
    expect(queue.status("a")?.state).toBe("running");
    expect(queue.status("b")?.state).toBe("queued");
    copyAt(0).finish(true);
    await settle();
    expect(queue.status("a")?.state).toBe("done");
    expect(queue.status("b")?.state).toBe("running");
  });

  it("reports progress while running", async () => {
    const { run, copyAt } = createFakeRunner();
    const queue = createCopyQueue(run);
    queue.start(requestFor("a"));
    await settle();
    copyAt(0).job.onProgress(0.42);
    expect(queue.status("a")).toEqual({ state: "running", progress: 0.42 });
  });

  it("joins a copy already under way instead of starting another", async () => {
    const { run, running } = createFakeRunner();
    const queue = createCopyQueue(run);
    queue.start(requestFor("a"));
    queue.start(requestFor("a"));
    await settle();
    expect(running).toHaveLength(1);
  });

  it("cancels a running copy through its signal", async () => {
    const { run, copyAt } = createFakeRunner();
    const queue = createCopyQueue(run);
    queue.start(requestFor("a"));
    await settle();
    queue.cancel("a");
    expect(copyAt(0).job.signal.aborted).toBe(true);
    copyAt(0).finish(false);
    await settle();
    expect(queue.status("a")?.state).toBe("cancelled");
  });

  it("skips a waiting copy that was cancelled", async () => {
    const { run, running, copyAt } = createFakeRunner();
    const queue = createCopyQueue(run);
    queue.start(requestFor("a"));
    queue.start(requestFor("b"));
    queue.cancel("b");
    expect(queue.status("b")?.state).toBe("cancelled");
    await settle();
    copyAt(0).finish(true);
    await settle();
    expect(running).toHaveLength(1);
  });

  it("marks a copy that fails or throws as failed", async () => {
    const queue = createCopyQueue(() => Promise.reject(new Error("no")));
    queue.start(requestFor("a"));
    await settle();
    expect(queue.status("a")?.state).toBe("failed");
    expect(queue.status("unknown")).toBeNull();
  });
});
