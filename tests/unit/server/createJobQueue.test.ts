import { describe, expect, it } from "vitest";
import createJobQueue, {
  type JobControls,
} from "@/lib/server/createJobQueue";

type Running = { controls: JobControls; finish: (isMade: boolean) => void };

// Jobs the test holds open until it finishes them.
const createFakeJobs = () => {
  const running: Running[] = [];
  const job = (id: string) => ({
    id,
    run: (controls: JobControls) => new Promise<boolean>((resolve) => {
      running.push({ controls, finish: resolve });
    }),
  });
  const runningAt = (index: number) => {
    const found = running[index];
    if (!found) throw new Error(`job ${index} never started`);
    return found;
  };
  return { job, running, runningAt };
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createJobQueue", () => {
  it("runs one job at a time, in order", async () => {
    const { job, runningAt } = createFakeJobs();
    const queue = createJobQueue();
    queue.start(job("copy:a"));
    queue.start(job("export:b"));
    await settle();
    expect(queue.status("copy:a")?.state).toBe("running");
    expect(queue.status("export:b")?.state).toBe("queued");
    runningAt(0).finish(true);
    await settle();
    expect(queue.status("copy:a")?.state).toBe("done");
    expect(queue.status("export:b")?.state).toBe("running");
  });

  it("reports progress while running", async () => {
    const { job, runningAt } = createFakeJobs();
    const queue = createJobQueue();
    queue.start(job("a"));
    await settle();
    runningAt(0).controls.onProgress(0.42);
    expect(queue.status("a")).toEqual({ state: "running", progress: 0.42 });
  });

  it("joins a job already under way instead of starting another", async () => {
    const { job, running } = createFakeJobs();
    const queue = createJobQueue();
    queue.start(job("a"));
    queue.start(job("a"));
    await settle();
    expect(running).toHaveLength(1);
  });

  it("cancels a running job through its signal", async () => {
    const { job, runningAt } = createFakeJobs();
    const queue = createJobQueue();
    queue.start(job("a"));
    await settle();
    queue.cancel("a");
    expect(runningAt(0).controls.signal.aborted).toBe(true);
    runningAt(0).finish(false);
    await settle();
    expect(queue.status("a")?.state).toBe("cancelled");
  });

  it("skips a waiting job that was cancelled", async () => {
    const { job, running, runningAt } = createFakeJobs();
    const queue = createJobQueue();
    queue.start(job("a"));
    queue.start(job("b"));
    queue.cancel("b");
    expect(queue.status("b")?.state).toBe("cancelled");
    await settle();
    runningAt(0).finish(true);
    await settle();
    expect(running).toHaveLength(1);
  });

  it("marks a job that fails or throws as failed", async () => {
    const queue = createJobQueue();
    const run = () => Promise.reject(new Error("no"));
    queue.start({ id: "a", run });
    await settle();
    expect(queue.status("a")?.state).toBe("failed");
    expect(queue.status("unknown")).toBeNull();
  });
});
