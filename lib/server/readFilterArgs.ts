import parseVersion from "./parseVersion";
import runTool from "./runTool";

// ffmpeg 7 reads a filter graph from a file with "-/filter_complex" and
// deprecates "-filter_complex_script", which 6 still needs. Builds with no
// release number ("N-11…", from git) are newer than 7.
const readMajorVersion = async () => {
  const result = await runTool("ffmpeg", ["-hide_banner", "-version"]);
  const version = result.ok ? parseVersion(result.stdout) : null;
  const major = /^n?(\d+)\./.exec(version ?? "")?.[1];
  return major === undefined ? null : Number(major);
};

// The filter graph goes in a file: a long edit's graph can pass Linux's
// 128 KB limit for one argument.
const readFilterArgs = async (scriptPath: string) => {
  const major = await readMajorVersion();
  const isOld = major !== null && major < 7;
  if (isOld) return ["-filter_complex_script", scriptPath];
  return ["-/filter_complex", scriptPath];
};

export default readFilterArgs;
