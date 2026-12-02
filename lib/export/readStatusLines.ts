import { z } from "zod";

type JobStatus = Readonly<{ state: string; progress: number }>;
type StatusLines = Readonly<{ last: JobStatus | null; rest: string }>;

const jobStatusSchema: z.ZodType<JobStatus> = z.object({
  state: z.string(),
  progress: z.number(),
});

const parseStatus = (line: string) => {
  try {
    const parsed = jobStatusSchema.safeParse(JSON.parse(line));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

// The export's progress stream sends one JSON status per line, but a read
// can end mid-line. Only whole lines count; the cut-off end is kept as rest
// for the next read.
const readStatusLines = (buffer: string): StatusLines => {
  const lines = buffer.split("\n");
  const rest = lines.pop() ?? "";
  const statuses = lines.map(parseStatus).filter((status) => status !== null);
  return { last: statuses.at(-1) ?? null, rest };
};

export type { JobStatus };
export default readStatusLines;
