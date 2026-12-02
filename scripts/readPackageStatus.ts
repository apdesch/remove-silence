import isSupportedVersion from "../lib/setup/isSupportedVersion.ts";
import parseVersion from "../lib/server/parseVersion.ts";
import runQuietly from "./runQuietly.ts";

type PackageStatus = "ready" | "missing" | "outdated";

// mkcert prints a bare "v1.4.4", which parseVersion doesn't read; only
// ffmpeg and ffprobe have a minimum version.
const isOutdated = (output: string) => {
  const version = parseVersion(output);
  return version !== null && !isSupportedVersion(version);
};

const readPackageStatus = (commands: readonly string[]): PackageStatus => {
  let status: PackageStatus = "ready";
  for (const command of commands) {
    const output = runQuietly(command, ["-version"]);
    if (output === null) return "missing";
    if (isOutdated(output)) status = "outdated";
  }
  return status;
};

export type { PackageStatus };
export default readPackageStatus;
