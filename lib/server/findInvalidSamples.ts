import runTool from "./runTool";

const countInvalid = [
  "astats=measure_perchannel=none",
  "measure_overall=Number_of_NaNs+Number_of_Infs",
].join(":");

// Whether the audio holds a NaN or infinite sample, counted by ffmpeg in
// one pass. True when it can't tell: cleaning clean audio changes nothing.
const findInvalidSamples = async (path: string) => {
  const result = await runTool("ffmpeg", [
    ...["-hide_banner", "-nostdin", "-nostats", "-i", `file:${path}`],
    ...["-map", "0:a:0", "-af", countInvalid, "-f", "null", "-"],
  ], { timeoutMs: 600_000, job: "Sample check" });
  if (!result.ok) return true;
  const counts = [...result.stderr.matchAll(/Number of \w+: ([\d.]+)/g)];
  return counts.length === 0 || counts.some(([, count]) => Number(count) > 0);
};

export default findInvalidSamples;
