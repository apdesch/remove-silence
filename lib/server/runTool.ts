import {
  execFile,
} from "node:child_process";
import { promisify } from "node:util";

import type { ExecFileOptionsWithStringEncoding } from "node:child_process";

type ToolError =
  | "not-found"
  | "timeout"
  | "output-too-large"
  | "exit-code"
  | "failed";
type ToolResult =
  | Readonly<{ ok: true; stdout: string }>
  | Readonly<{ ok: false; error: ToolError; stderr: string }>;
type ToolOptions = Readonly<{ timeoutMs?: number; maxOutputBytes?: number }>;

const execFileAsync = promisify(execFile);
const defaultTimeoutMilliseconds = 10_000;
const defaultMaxOutputBytes = 4 * 1024 * 1024;

const readField = (error: unknown, field: string): unknown => {
  if (typeof error !== "object" || error === null) return undefined;
  return Reflect.get(error, field);
};

const classifyError = (error: unknown): ToolError => {
  const code = readField(error, "code");
  if (code === "ENOENT") return "not-found";
  if (code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") return "output-too-large";
  if (readField(error, "killed") === true) return "timeout";
  if (typeof code === "number") return "exit-code";
  return "failed";
};

const toExecOptions = (
  options: ToolOptions,
): ExecFileOptionsWithStringEncoding => {
  return {
    timeout: options.timeoutMs ?? defaultTimeoutMilliseconds,
    maxBuffer: options.maxOutputBytes ?? defaultMaxOutputBytes,
    windowsHide: true,
    encoding: "utf8",
  };
};

const toFailure = (error: unknown): ToolResult => {
  const stderr = readField(error, "stderr");
  return {
    ok: false,
    error: classifyError(error),
    stderr: typeof stderr === "string" ? stderr : "",
  };
};

const runTool = async (
  command: string,
  args: readonly string[],
  options: ToolOptions = {},
): Promise<ToolResult> => {
  try {
    const execOptions = toExecOptions(options);
    const { stdout } = await execFileAsync(command, [...args], execOptions);
    return { ok: true, stdout };
  } catch (error) {
    return toFailure(error);
  }
};

export default runTool;
