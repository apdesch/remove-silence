import { z } from "zod";

import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { SequenceMode } from "@/lib/timeline/buildSequence";
import type { MediaFormat } from "./chooseEncoding";

import tidyKeptRanges from "./tidyKeptRanges";

type ExportRequest = Readonly<{
  format: MediaFormat;
  mode: SequenceMode;
  kept: readonly FrameRange[];
  // Fade audio at cuts; a request without it keeps hard cuts.
  fades: boolean;
}>;

const keptRangeSchema: z.ZodType<FrameRange> = z
  .object({
    start: z.number().int().min(0),
    end: z.number().int().positive(),
  })
  .refine((range) => range.end > range.start);

const exportRequestSchema: z.ZodType<ExportRequest> = z.object({
  format: z.enum(["source", "mp4", "mov", "wav", "mp3", "ogg"]),
  mode: z.enum(["ripple", "gaps"]),
  kept: z.array(keptRangeSchema).min(1).max(100_000),
  fades: z.boolean().catch(false),
});

// The format and the kept frame ranges (tidied), or null for anything
// else (PLAN §7: export parameters are checked with a schema).
const parseExportRequest = (body: unknown): ExportRequest | null => {
  const parsed = exportRequestSchema.safeParse(body);
  if (!parsed.success) return null;
  return { ...parsed.data, kept: tidyKeptRanges(parsed.data.kept) };
};

export type { ExportRequest };
export default parseExportRequest;
