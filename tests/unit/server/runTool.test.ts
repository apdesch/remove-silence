import { describe, expect, it } from "vitest";
import runTool from "@/lib/server/runTool";

const node = process.execPath;

const runScript = (script: string, options = {}) => {
  return runTool(node, ["-e", script], options);
};

describe("runTool", () => {
  it("returns stdout on success", async () => {
    const result = await runScript("process.stdout.write('hello')");
    expect(result).toEqual({
      ok: true,
      stdout: "hello"
    });
  });

  it("passes arguments without a shell", async () => {
    const script = "process.stdout.write(process.argv[1])";
    const result = await runTool(node, ["-e", script, "a; rm -rf /"]);
    expect(result).toEqual({
      ok: true,
      stdout: "a; rm -rf /"
    });
  });

  it("reports a non-zero exit with stderr", async () => {
    const script = "process.stderr.write('bad input'); process.exit(3)";
    const result = await runScript(script);
    expect(result).toEqual({
      ok: false,
      error: "exit-code",
      stderr: "bad input"
    });
  });

  it("reports a missing program", async () => {
    const result = await runTool("definitely-not-a-real-program", []);
    expect(result).toMatchObject({
      ok: false,
      error: "not-found"
    });
  });

  it("stops programs that run too long", async () => {
    const options = { timeoutMs: 200 };
    const result = await runScript("setTimeout(() => {}, 5000)", options);
    expect(result).toMatchObject({
      ok: false,
      error: "timeout"
    });
  });

  it("stops programs that print too much", async () => {
    const options = { maxOutputBytes: 1000 };
    const script = "process.stdout.write('x'.repeat(5000))";
    const result = await runScript(script, options);
    expect(result).toMatchObject({
      ok: false,
      error: "output-too-large"
    });
  });
});
