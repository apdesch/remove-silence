import { spawn } from "node:child_process";

import processLimit from "./processLimit";
import toResponseBody from "./toResponseBody";

// Waits for a free process slot, which the program holds until it exits,
// or until it fails to start.
const streamTool = async (
  command: string,
  args: readonly string[],
  signal?: AbortSignal,
) => {
  const release = await processLimit.acquire();
  const child = spawn(command, [...args], {
    stdio: ["ignore", "pipe", "ignore"],
    windowsHide: true,
    signal,
  });
  child.on("error", release);
  child.on("close", release);
  return toResponseBody(child.stdout);
};

export default streamTool;
