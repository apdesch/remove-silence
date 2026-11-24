import type { FrameRange } from "@/lib/detect/toFrameRegions";
import computeKeptRanges from "./computeKeptRanges";
import findClips from "./findClips";
import trimCut from "./trimCut";
import trimRegion, { type RegionEdge } from "./trimRegion";
import type { Region, TimelineDocument } from "./createTimelineDocument";

type TrimAction = Readonly<{
  type: "trimRegion";
  id: string;
  edge: RegionEdge;
  frame: number;
}>;

type RegionAction =
  | Readonly<{ type: "toggleKeep"; id: string }>
  | Readonly<{ type: "deleteRegion"; id: string }>
  | TrimAction;

type RemoveClipAction = Readonly<{
  type: "removeClip";
  start: number;
  end: number;
}>;

// After a cut: clips are addressed by their place in the cut list, and
// frames are file frames.
type CutAction =
  | Readonly<{
      type: "trimCut";
      index: number;
      edge: RegionEdge;
      frame: number;
    }>
  | Readonly<{ type: "removeCut"; index: number }>;

type TimelineAction =
  | RegionAction
  | RemoveClipAction
  | CutAction
  | Readonly<{ type: "replaceRegions"; ranges: readonly FrameRange[] }>
  | Readonly<{ type: "rippleDelete" }>;

const createRegion = ({ start, end }: FrameRange): Region => ({
  id: `region-${start}`,
  start,
  end,
  state: "remove",
});

const hasRegion = (document: TimelineDocument, id: string) => {
  return document.regions.some((region) => region.id === id);
};

const toggleRegionState = (region: Region): Region => ({
  ...region,
  state: region.state === "remove" ? "keep" : "remove",
});

const toggleKeep = (
  document: TimelineDocument,
  id: string,
): TimelineDocument => ({
  ...document,
  regions: document.regions.map((region) => {
    return region.id === id ? toggleRegionState(region) : region;
  }),
});

const deleteRegion = (
  document: TimelineDocument,
  id: string,
): TimelineDocument => ({
  ...document,
  regions: document.regions.filter((region) => region.id !== id),
});

const replaceRegions = (
  document: TimelineDocument,
  ranges: readonly FrameRange[],
): TimelineDocument => ({
  ...document,
  regions: ranges.map(createRegion),
  cuts: null,
});

const isWholeFile = (cuts: readonly FrameRange[], totalFrames: number) => {
  const [onlyCut] = cuts;
  if (cuts.length !== 1 || !onlyCut) return false;
  return onlyCut.start === 0 && onlyCut.end === totalFrames;
};

const rippleDelete = (document: TimelineDocument): TimelineDocument => {
  const cuts = computeKeptRanges(document.regions, document.totalFrames);
  const removesNothing = isWholeFile(cuts, document.totalFrames);
  const isCut = document.cuts !== null;
  if (isCut || cuts.length === 0 || removesNothing) return document;
  return { ...document, cuts };
};

const trim = (document: TimelineDocument, action: TrimAction) => {
  const { id, edge, frame } = action;
  const { regions, totalFrames } = document;
  const trimmed = trimRegion(regions, id, edge, frame, totalFrames);
  if (trimmed === regions) return document;
  return { ...document, regions: trimmed };
};

const editRegion = (document: TimelineDocument, action: RegionAction) => {
  const isLocked = document.cuts !== null;
  if (isLocked || !hasRegion(document, action.id)) return document;
  if (action.type === "toggleKeep") return toggleKeep(document, action.id);
  if (action.type === "deleteRegion") return deleteRegion(document, action.id);
  return trim(document, action);
};

// Marks a whole clip for removal. Only an exact clip (the full gap between
// regions) is accepted, so the new region can touch its neighbours but
// never cover them.
const removeClip = (
  document: TimelineDocument,
  action: RemoveClipAction,
): TimelineDocument => {
  if (document.cuts !== null) return document;
  const clips = findClips(document.regions, document.totalFrames);
  const isClip = clips.some((clip) => {
    return clip.start === action.start && clip.end === action.end;
  });
  if (!isClip) return document;
  const region = createRegion({ start: action.start, end: action.end });
  const regions = [...document.regions, region];
  const sorted = regions.toSorted((first, second) => {
    return first.start - second.start;
  });
  return { ...document, regions: sorted };
};

// A cut always keeps at least one clip: an empty sequence has no length.
const removeCut = (
  document: TimelineDocument,
  cuts: readonly FrameRange[],
  removed: number,
): TimelineDocument => {
  if (cuts.length === 1) return document;
  return { ...document, cuts: cuts.filter((_cut, index) => index !== removed) };
};

const editCut = (
  document: TimelineDocument,
  action: CutAction,
): TimelineDocument => {
  const { cuts, totalFrames } = document;
  if (!cuts || !cuts[action.index]) return document;
  const { index } = action;
  if (action.type === "removeCut") return removeCut(document, cuts, index);
  const { edge, frame } = action;
  const trimmed = trimCut(cuts, index, edge, frame, totalFrames);
  if (trimmed === cuts) return document;
  return { ...document, cuts: trimmed };
};

const timelineReducer = (
  document: TimelineDocument,
  action: TimelineAction,
): TimelineDocument => {
  switch (action.type) {
    case "replaceRegions":
      return replaceRegions(document, action.ranges);
    case "rippleDelete":
      return rippleDelete(document);
    case "removeClip":
      return removeClip(document, action);
    case "trimCut":
    case "removeCut":
      return editCut(document, action);
    default:
      return editRegion(document, action);
  }
};

export type { TimelineAction };
export default timelineReducer;
