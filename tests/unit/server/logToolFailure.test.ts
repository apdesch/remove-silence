import { afterEach, describe, expect, it, vi } from "vitest";

import logToolFailure from "@/lib/server/logToolFailure";

const logged = () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  return () => spy.mock.calls.map((call) => String(call[0]));
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("logToolFailure", () => {
  it("names the job and the reason, then ffmpeg's last 20 lines", () => {
    const read = logged();
    const stderr = Array.from({ length: 25 }, (_, index) => `line ${index}`);
    logToolFailure("Export", "exit code 1", stderr.join("\n"));
    const lines = read()[0]?.split("\n") ?? [];
    expect(lines[0]).toBe("Export failed (exit code 1)");
    expect(lines.slice(1)).toEqual(
      stderr.slice(5).map((line) => `  ${line}`),
    );
  });

  it("skips blank lines and Windows line ends", () => {
    const read = logged();
    logToolFailure("Probe", "exit-code", "first\r\n\r\n  \nInvalid data\r\n");
    expect(read()).toEqual([
      "Probe failed (exit-code)\n  first\n  Invalid data",
    ]);
  });

  it("logs just the heading when there's no output", () => {
    const read = logged();
    logToolFailure("Export", "couldn't start ffmpeg", "");
    expect(read()).toEqual(["Export failed (couldn't start ffmpeg)"]);
  });
});
