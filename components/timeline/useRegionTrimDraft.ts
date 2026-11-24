import { useState, type RefObject } from "react";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import trimRegion from "@/lib/timeline/trimRegion";
import type { TrimRequest } from "./RegionOverlay";
import type { SnapTo } from "./useSnapping";

type RegionTrimState = {
  draft: TrimRequest | null;
  shownRegions: readonly Region[];
  preview: (request: TrimRequest, isSnapOff: boolean) => void;
  commit: () => void;
};
type RegionTrimDraft = {
  regions: readonly Region[];
  totalFrames: number;
  mediaRef: RefObject<HTMLMediaElement | null>;
  framesPerSecond: number;
  snapTo: SnapTo;
  onEdit: (action: TimelineAction) => void;
};

const applyDraft = (
  regions: readonly Region[],
  draft: TrimRequest | null,
  totalFrames: number,
) => {
  if (!draft) return regions;
  return trimRegion(regions, draft.id, draft.edge, draft.frame, totalFrames);
};

const createPreview = (
  trim: RegionTrimDraft,
  setDraft: (draft: TrimRequest) => void,
) => {
  return (request: TrimRequest, isSnapOff: boolean) => {
    const playheadSeconds = trim.mediaRef.current?.currentTime ?? 0;
    const playheadFrame = Math.round(playheadSeconds * trim.framesPerSecond);
    const frame = trim.snapTo(request.frame, [playheadFrame], isSnapOff);
    setDraft({ ...request, frame });
  };
};

// Trimming a silence: while a handle is dragged the regions are drawn with
// the trim applied through the same clamp the commit uses, so the preview
// never overlaps; release commits one undo step. The handle snaps to the
// playhead; neighbours are hard stops.
const useRegionTrimDraft = (trim: RegionTrimDraft): RegionTrimState => {
  const { regions, totalFrames } = trim;
  const [draft, setDraft] = useState<TrimRequest | null>(null);
  const preview = createPreview(trim, setDraft);
  const commit = () => {
    if (draft) trim.onEdit({ type: "trimRegion", ...draft });
    setDraft(null);
  };
  const shownRegions = applyDraft(regions, draft, totalFrames);
  return {
    draft,
    shownRegions,
    preview,
    commit,
  };
};

export type { RegionTrimState };
export default useRegionTrimDraft;
