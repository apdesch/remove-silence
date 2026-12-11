import type { AudioLoader } from "./createAudioLoader";

type AnalysisState = Readonly<{
  levels: Float32Array | null;
  loader: AudioLoader | null;
}>;

const initialAnalysisState: AnalysisState = { levels: null, loader: null };

export type { AnalysisState };
export default initialAnalysisState;
