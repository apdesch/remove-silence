import { afterEach, describe, expect, it, vi } from "vitest";

import runFfmpegJob from "@/lib/server/runFfmpegJob";

const spyOnErrors = () => {
  return vi.spyOn(console, "error").mockImplementation(() => undefined);
};

const run = (args: string[], signal = new AbortController().signal) => {
  return runFfmpegJob({
    job: "Export",
    args,
    signal,
    onProgress: () => {},
  });
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("runFfmpegJob", () => {
  it("logs the end of ffmpeg's errors when it fails", async () => {
    const errors = spyOnErrors();
    const missing = "file:/nonexistent/remove-silence-test.wav";
    expect(await run(["-hide_banner", "-i", missing, "-f", "null", "-"]))
      .toBe(false);
    const message = String(errors.mock.calls[0]?.[0]);
    expect(message).toMatch(/^Export failed \(exit code \d+\)\n {2}\S/);
    expect(message).toContain("No such file or directory");
  });

  it("logs nothing when it's canceled", async () => {
    const errors = spyOnErrors();
    const controller = new AbortController();
    const tone = ["-f", "lavfi", "-i", "sine=duration=60", "-f", "null", "-"];
    const finished = run(["-hide_banner", "-re", ...tone], controller.signal);
    setTimeout(() => controller.abort(), 200);
    expect(await finished).toBe(false);
    expect(errors).not.toHaveBeenCalled();
  });

  it("logs nothing when it succeeds", async () => {
    const errors = spyOnErrors();
    const tone = ["-f", "lavfi", "-i", "sine=duration=0.1", "-f", "null", "-"];
    expect(await run(["-hide_banner", ...tone])).toBe(true);
    expect(errors).not.toHaveBeenCalled();
  });
});
