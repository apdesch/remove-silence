import { z } from "zod";

import type { PlaybackSettings } from "./defaultPlaybackSettings";

import defaultPlaybackSettings from "./defaultPlaybackSettings";
import playbackSpeeds from "./playbackSpeeds";

const defaults = defaultPlaybackSettings;

const settingsSchema = z.object({
  follow: z.enum(["scroll", "fixed", "off"]).catch(defaults.follow),
  hoverPlayhead: z.boolean().catch(defaults.hoverPlayhead),
  snapping: z.boolean().catch(defaults.snapping),
  skipSilences: z.boolean().catch(defaults.skipSilences),
  loop: z.boolean().catch(defaults.loop),
  scrubAudio: z.boolean().catch(defaults.scrubAudio),
  tapePitch: z.boolean().catch(defaults.tapePitch),
  speed: z
    .number()
    .refine((speed) => playbackSpeeds.includes(speed))
    .catch(defaults.speed),
  volume: z.number().min(0).max(1).catch(defaults.volume),
  volumeBeforeSilence: z
    .number()
    .gt(0)
    .max(1)
    .catch(defaults.volumeBeforeSilence),
  fadeAudio: z.boolean().catch(defaults.fadeAudio),
  volumeMeter: z.boolean().catch(defaults.volumeMeter),
});

const readJson = (stored: string) => {
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
};

// Whatever is stored, junk included, comes back as valid settings: each
// field that can't be read falls back to its default on its own.
const parsePlaybackSettings = (stored: string | null): PlaybackSettings => {
  if (!stored) return defaults;
  const parsed = settingsSchema.safeParse(readJson(stored));
  return parsed.success ? parsed.data : defaults;
};

export default parsePlaybackSettings;
