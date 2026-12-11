import { z } from "zod";

type ProbeTags = Readonly<Record<string, string>> | undefined;

type ProbeStream = Readonly<{
  index?: number;
  codec_type?: string;
  codec_name?: string;
  codec_tag_string?: string;
  profile?: string;
  level?: number;
  pix_fmt?: string;
  bits_per_raw_sample?: string;
  width?: number;
  height?: number;
  coded_width?: number;
  coded_height?: number;
  time_base?: string;
  extradata?: string;
  r_frame_rate?: string;
  avg_frame_rate?: string;
  sample_rate?: string;
  channels?: number;
  duration?: string;
  nb_frames?: string;
  disposition?: Readonly<{ attached_pic?: number; default?: number }>;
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
  index: z.number().optional(),
  codec_type: z.string().optional(),
  codec_name: z.string().optional(),
  codec_tag_string: z.string().optional(),
  profile: z.string().optional(),
  level: z.number().optional(),
  pix_fmt: z.string().optional(),
  bits_per_raw_sample: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  coded_width: z.number().optional(),
  coded_height: z.number().optional(),
  time_base: z.string().optional(),
  extradata: z.string().optional(),
  r_frame_rate: z.string().optional(),
  avg_frame_rate: z.string().optional(),
  sample_rate: z.string().optional(),
  channels: z.number().optional(),
  duration: z.string().optional(),
  nb_frames: z.string().optional(),
  disposition: z
    .object({
      attached_pic: z.number().optional(),
      default: z.number().optional(),
    })
    .optional(),
  tags: tagsSchema,
});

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
