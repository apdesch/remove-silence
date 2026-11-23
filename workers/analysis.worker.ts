import handleAnalysisRequest, {
  INITIAL_ANALYSIS_STATE,
  type AnalysisReply,
  type AnalysisRequest
} from "@/lib/analysis/handleAnalysisRequest";

type WorkerScope = Readonly<{
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<AnalysisRequest>) => void
  ) => void;
  postMessage: (message: AnalysisReply, transfer: ArrayBuffer[]) => void;
}>;

const scope = globalThis as unknown as WorkerScope;

const startAnalysisWorker = () => {
  let state = INITIAL_ANALYSIS_STATE;
  scope.addEventListener("message", (event) => {
    const result = handleAnalysisRequest(state, event.data);
    state = result.state;
    scope.postMessage(result.reply, [...result.transfer]);
  });
};

startAnalysisWorker();
