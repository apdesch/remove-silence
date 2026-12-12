import type { Region } from "./createTimelineDocument";
import type { TrimSoundAction } from "./edits/trimSound";
import type { TrackSelection } from "./listTrackItems";

import trimSound from "./edits/trimSound";
import findSounds from "./findSounds";

// What stays selected after a sound's edge moves: the sound, at its new
// size, or, when the drag shrank it to nothing, the silence it joined.
const findSoundTrimSelection = (
  regions: readonly Region[],
  action: TrimSoundAction,
  totalFrames: number,
): TrackSelection | null => {
  const document = { regions, added: [], totalFrames };
  const trimmed = trimSound(document, action).regions;
  const probe = action.edge === "start" ? action.end - 1 : action.start;
  const isAtProbe = (range: { start: number; end: number }) => {
    return range.start <= probe && probe < range.end;
  };
  const sound = findSounds(trimmed, totalFrames).find(isAtProbe);
  if (sound) return { kind: "sound", start: sound.start, end: sound.end };
  const silence = trimmed.find(isAtProbe);
  return silence ? { kind: "silence", id: silence.id } : null;
};

export default findSoundTrimSelection;
