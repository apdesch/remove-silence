import { spawn } from "node:child_process";

import toResponseBody from "./toResponseBody";

const ignoreSpawnError = () => undefined;

const streamTool = (
  command: string,
  args: readonly string[],
  signal?: AbortSignal,
) => {
  const child = spawn(command, [...args], {
    stdio: ["ignore", "pipe", "ignore"],
    windowsHide: true,
    signal,
  });
  child.on("error", ignoreSpawnError);
  return toResponseBody(child.stdout);
};

export default streamTool;
