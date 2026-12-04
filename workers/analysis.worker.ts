import type {
  AnalysisReply,
  AnalysisRequest,
} from "@/lib/analysis/handleAnalysisRequest";

import handleAnalysisRequest from "@/lib/analysis/handleAnalysisRequest";
import initialAnalysisState from "@/lib/analysis/initialAnalysisState";

type WorkerScope = Readonly<{
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<AnalysisRequest>) => void,
  ) => void;
  postMessage: (message: AnalysisReply, transfer: ArrayBuffer[]) => void;
}>;

// The project's TypeScript lib types globalThis as a window, not a worker.
// eslint-disable-next-line @typescript-eslint/consistent-type-assertions
const scope = globalThis as unknown as WorkerScope;

const startAnalysisWorker = () => {
  let state = initialAnalysisState;
  scope.addEventListener("message", (event) => {
    const result = handleAnalysisRequest(state, event.data);
    state = result.state;
    scope.postMessage(result.reply, [...result.transfer]);
  });
};

startAnalysisWorker();
