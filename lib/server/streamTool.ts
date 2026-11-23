import { spawn } from "node:child_process";
import { Readable } from "node:stream";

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
  return Readable.toWeb(child.stdout) as ReadableStream<Uint8Array>;
};

export default streamTool;
