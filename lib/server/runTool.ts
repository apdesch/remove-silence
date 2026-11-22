import { execFile } from "node:child_process";
import { promisify } from "node:util";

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
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_OUTPUT_BYTES = 4 * 1024 * 1024;

const readField = (error: unknown, field: string) => {
  if (typeof error !== "object" || error === null) return undefined;
  return (error as Record<string, unknown>)[field];
};

const classifyError = (error: unknown): ToolError => {
  const code = readField(error, "code");
  if (code === "ENOENT") return "not-found";
  if (code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") return "output-too-large";
  if (readField(error, "killed") === true) return "timeout";
  if (typeof code === "number") return "exit-code";
  return "failed";
};

const toExecOptions = (options: ToolOptions) => {
  return {
    timeout: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    maxBuffer: options.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES,
    windowsHide: true,
    encoding: "utf8"
  } as const;
};

const toFailure = (error: unknown): ToolResult => {
  const stderr = readField(error, "stderr");
  return {
    ok: false,
    error: classifyError(error),
    stderr: typeof stderr === "string" ? stderr : ""
  };
};

const runTool = async (
  command: string,
  args: readonly string[],
  options: ToolOptions = {}
): Promise<ToolResult> => {
  try {
    const execOptions = toExecOptions(options);
    const { stdout } = await execFileAsync(command, [...args], execOptions);
    return {
      ok: true,
      stdout
    };
  } catch (error) {
    return toFailure(error);
  }
};

export default runTool;
