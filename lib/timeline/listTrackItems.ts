import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "./createTimelineDocument";

type TrackSelection =
  | { kind: "silence"; id: string }
  | { kind: "sound"; start: number; end: number };

type TrackItem = Readonly<{
  key: string;
  start: number;
  end: number;
  selection: TrackSelection;
}>;

const byStart = (first: TrackItem, second: TrackItem) => {
  return first.start - second.start;
};

// Everything selectable on the track in time order: the sounds (from
// findSounds) and the silences.
const listTrackItems = (
  regions: readonly Region[],
  sounds: readonly FrameRange[],
): readonly TrackItem[] => {
  const soundItems = sounds.map((sound): TrackItem => ({
    key: `sound-${sound.start}`,
    ...sound,
    selection: { kind: "sound", ...sound },
  }));
  const silences = regions.map((region): TrackItem => ({
    key: region.id,
    start: region.start,
    end: region.end,
    selection: { kind: "silence", id: region.id },
  }));
  return [...soundItems, ...silences].toSorted(byStart);
};

export type { TrackItem, TrackSelection };
export default listTrackItems;
