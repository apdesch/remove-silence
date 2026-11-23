type AnalysisState = Readonly<{ levels: Float32Array | null }>;

const initialAnalysisState: AnalysisState = { levels: null };

export type { AnalysisState };
export default initialAnalysisState;
