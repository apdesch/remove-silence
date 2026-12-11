import type {
  AnalysisReply,
  AnalysisRequest,
} from "@/lib/analysis/handleAnalysisRequest";
import type { FetchRequest } from "@/lib/analysis/streamAudio";

import handleAnalysisRequest from "@/lib/analysis/handleAnalysisRequest";
import initialAnalysisState from "@/lib/analysis/initialAnalysisState";
import streamAudio from "@/lib/analysis/streamAudio";

type WorkerMessage = AnalysisRequest | FetchRequest;

type WorkerScope = Readonly<{
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<WorkerMessage>) => void,
  ) => void;
  postMessage: (message: AnalysisReply, transfer: ArrayBuffer[]) => void;
}>;

// The project's TypeScript lib types globalThis as a window, not a worker.
// eslint-disable-next-line @typescript-eslint/consistent-type-assertions
const scope = globalThis as unknown as WorkerScope;

const startAnalysisWorker = () => {
  let state = initialAnalysisState;
  const handle = (request: AnalysisRequest) => {
    const result = handleAnalysisRequest(state, request);
    state = result.state;
    if (result.reply) scope.postMessage(result.reply, [...result.transfer]);
  };
  const fail = () => scope.postMessage({ type: "failed" }, []);
  scope.addEventListener("message", ({ data }) => {
    if (data.type !== "fetch") return handle(data);
    streamAudio(data.source, handle).catch(fail);
  });
};

startAnalysisWorker();
