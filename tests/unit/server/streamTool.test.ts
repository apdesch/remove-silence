import { describe, expect, it } from "vitest";

import streamTool from "@/lib/server/streamTool";

const node = process.execPath;

const readText = async (stream: ReadableStream<Uint8Array>) => {
  return new Response(stream).text();
};

const isRunning = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

describe("streamTool", () => {
  it("streams the program's output", async () => {
    const script = [
      "process.stdout.write('first');",
      "process.stdout.write('second');",
    ].join(" ");
    const stream = await streamTool(node, ["-e", script]);
    expect(await readText(stream)).toBe("firstsecond");
  });

  it("ends quietly when the program cannot start", async () => {
    const stream = await streamTool("definitely-not-a-real-program", []);
    await expect(readText(stream)).resolves.toBeDefined();
  });

  it("stops the program when the request is aborted", async () => {
    const controller = new AbortController();
    const script = "console.log(process.pid); setInterval(() => {}, 1000)";
    const stream = await streamTool(node, ["-e", script], controller.signal);
    const reader = stream.getReader();
    const { value } = await reader.read();
    const pid = Number(new TextDecoder().decode(value).trim());
    expect(isRunning(pid)).toBe(true);
    controller.abort();
    await expect.poll(() => isRunning(pid)).toBe(false);
  });
});
