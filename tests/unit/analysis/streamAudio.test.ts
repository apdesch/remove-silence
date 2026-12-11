import { afterEach, describe, expect, it, vi } from "vitest";

import type { AnalysisRequest } from "@/lib/analysis/handleAnalysisRequest";

import streamAudio from "@/lib/analysis/streamAudio";

const source = { mediaId: "take", channels: 2 };

const answerWith = (headers: Record<string, string>, ok = true) => {
  const body = new ReadableStream<Uint8Array>({
    start: (controller) => {
      controller.enqueue(new Uint8Array(8));
      controller.enqueue(new Uint8Array(3));
      controller.close();
    },
  });
  const response = new Response(body, { headers, status: ok ? 200 : 500 });
  vi.stubGlobal("fetch", vi.fn(async () => response));
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("streamAudio", () => {
  it("hands over the format, each chunk, then the end", async () => {
    answerWith({ "x-sample-rate": "16000" });
    const handled: AnalysisRequest[] = [];
    await streamAudio(source, (request) => handled.push(request));
    expect(handled.map((request) => request.type))
      .toEqual(["start", "chunk", "chunk", "end"]);
    expect(handled[0]).toEqual({
      type: "start",
      sampleRate: 16_000,
      channels: 2,
    });
    expect(fetch).toHaveBeenCalledWith("/api/media/take/pcm?channels=2");
  });

  it("fails without a usable sample rate, handing over nothing", async () => {
    answerWith({});
    const handle = vi.fn();
    await expect(streamAudio(source, handle)).rejects.toThrow();
    expect(handle).not.toHaveBeenCalled();
  });

  it("fails when the server does", async () => {
    answerWith({ "x-sample-rate": "16000" }, false);
    await expect(streamAudio(source, vi.fn())).rejects.toThrow();
  });
});
