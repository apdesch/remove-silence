import { z } from "zod";

type ProbeTags = Readonly<Record<string, string>> | undefined;
type ProbeStream = Readonly<{
  codec_type?: string;
  codec_name?: string;
  width?: number;
  height?: number;
  r_frame_rate?: string;
  avg_frame_rate?: string;
  sample_rate?: string;
  channels?: number;
  duration?: string;
  nb_frames?: string;
  nb_read_packets?: string;
  disposition?: Readonly<{ attached_pic?: number }>;
  tags?: ProbeTags;
}>;
type ProbeData = Readonly<{
  streams: readonly ProbeStream[];
  format?: Readonly<{
    duration?: string;
    format_name?: string;
    tags?: ProbeTags;
  }>;
}>;

const tagsSchema = z.record(z.string(), z.string()).optional();
const streamSchema = z.object({
  codec_type: z.string().optional(),
  codec_name: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  r_frame_rate: z.string().optional(),
  avg_frame_rate: z.string().optional(),
  sample_rate: z.string().optional(),
  channels: z.number().optional(),
  duration: z.string().optional(),
  nb_frames: z.string().optional(),
  nb_read_packets: z.string().optional(),
  disposition: z.object({ attached_pic: z.number().optional() }).optional(),
  tags: tagsSchema,
});

// The parts of ffprobe's JSON the app reads; anything else is ignored. The
// named types above are what the rest of the code sees.
const probeSchema: z.ZodType<ProbeData> = z.object({
  streams: z.array(streamSchema).default([]),
  format: z
    .object({
      duration: z.string().optional(),
      format_name: z.string().optional(),
      tags: tagsSchema,
    })
    .optional(),
});

export type { ProbeData, ProbeStream };
export default probeSchema;
