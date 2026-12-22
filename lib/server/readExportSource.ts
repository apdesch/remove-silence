import { z } from "zod";

import type { SourceCodecs } from "@/lib/export/sourceEncoding";
import type { AudioRepair } from "@/lib/media/prepareAudioFilter";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";

type ExportSource = Readonly<{
  codecs: SourceCodecs;
  rate: FrameRate;
  isVariableFrameRate: boolean;
  sampleRate: number;
  repair: AudioRepair;
  startTimecode: string | null;
  durationSeconds: number;
}>;

type StoredDetails = Readonly<{
  fileName: string;
  info: Readonly<{
    durationSeconds: number;
    audio: Readonly<{
      codec: string;
      sampleRate: number;
      offsetSamples: number;
      hasInvalidSamples: boolean;
    }>;
    video: Readonly<{
      codec: string;
      profile: string | null;
      frameRate: FrameRate;
      isVariableFrameRate: boolean;
    }> | null;
    startTimecode: Readonly<{ text: string }> | null;
  }>;
}>;

const storedDetailsSchema: z.ZodType<StoredDetails> = z.object({
  fileName: z.string(),
  info: z.object({
    durationSeconds: z.number().positive(),
    audio: z.object({
      codec: z.string(),
      sampleRate: z.number().positive(),
      offsetSamples: z.number().int(),
      hasInvalidSamples: z.boolean().catch(false),
    }),
    video: z
      .object({
        codec: z.string(),
        profile: z.string().nullable(),
        frameRate: z.object({
          numerator: z.number().int().positive(),
          denominator: z.number().int().positive(),
        }),
        isVariableFrameRate: z.boolean(),
      })
      .nullable(),
    startTimecode: z.object({ text: z.string() }).nullable(),
  }),
});

// Audio-only edits count hundredths of a second (getPlaybackTimebase).
const hundredths: FrameRate = { numerator: 100, denominator: 1 };

const toCodecs = ({ fileName, info }: StoredDetails): SourceCodecs => {
  return {
    fileName,
    videoCodec: info.video?.codec ?? null,
    videoProfile: info.video?.profile ?? null,
    audioCodec: info.audio.codec,
  };
};

// What an export needs from the upload's stored details, or null if they
// don't hold it.
const readExportSource = (record: unknown): ExportSource | null => {
  const parsed = storedDetailsSchema.safeParse(record);
  if (!parsed.success) return null;
  const { info } = parsed.data;
  return {
    codecs: toCodecs(parsed.data),
    rate: info.video?.frameRate ?? hundredths,
    isVariableFrameRate: info.video?.isVariableFrameRate ?? false,
    sampleRate: info.audio.sampleRate,
    repair: info.audio,
    startTimecode: info.startTimecode?.text ?? null,
    durationSeconds: info.durationSeconds,
  };
};

export type { ExportSource };
export default readExportSource;
