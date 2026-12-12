import { useState } from "react";

import type { RefObject } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { SoundEdgeMove } from "@/lib/timeline/edits/moveSoundEdge";
import type { TrimSoundAction } from "@/lib/timeline/edits/trimSound";
import type { TrackSelection } from "@/lib/timeline/listTrackItems";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { TrimRequest } from "./RegionOverlay";
import type { DrawDraft } from "./useDrawRegion";
import type { SnapTo } from "./useSnapping";

import moveSoundEdge from "@/lib/timeline/edits/moveSoundEdge";
import findSoundTrimSelection from "@/lib/timeline/findSoundTrimSelection";
import trimRegion from "@/lib/timeline/trimRegion";

type RegionTrimState = {
  draft: TrimRequest | null;
  soundDraft: SoundEdgeMove | null;
  drawDraft: DrawDraft | null;
  shownRegions: readonly Region[];
  showSound: (sound: FrameRange) => FrameRange;
  preview: (request: TrimRequest, isSnapOff: boolean) => void;
  previewSound: (request: SoundEdgeMove, isSnapOff: boolean) => void;
  commit: () => void;
  commitSound: (onSelect: (selection: TrackSelection) => void) => void;
  previewDraw: (draft: DrawDraft | null) => void;
  snap: (frame: number, isSnapOff: boolean) => number;
};

type RegionTrimDraft = {
  regions: readonly Region[];
  totalFrames: number;
  mediaRef: RefObject<HTMLMediaElement | null>;
  framesPerSecond: number;
  snapTo: SnapTo;
  onEdit: (action: TimelineAction) => void;
};

type Drafts = {
  draft: TrimRequest | null;
  soundDraft: SoundEdgeMove | null;
  drawDraft: DrawDraft | null;
};

// A silence being drawn, shown as a region of its own until release.
const addDrawn = (regions: readonly Region[], range: FrameRange) => {
  const drawn = { id: "region-drawing", ...range };
  return [...regions, drawn].toSorted((first, second) => {
    return first.start - second.start;
  });
};

const applyDrafts = (
  regions: readonly Region[],
  drafts: Drafts,
  totalFrames: number,
) => {
  const { draft, soundDraft, drawDraft } = drafts;
  if (drawDraft) return addDrawn(regions, drawDraft.range);
  const moved = soundDraft && moveSoundEdge(regions, soundDraft, totalFrames);
  if (moved) return moved.regions;
  if (!draft) return regions;
  return trimRegion(regions, draft, totalFrames);
};

const createSnap = (trim: RegionTrimDraft) => {
  return (frame: number, isSnapOff: boolean) => {
    const playheadSeconds = trim.mediaRef.current?.currentTime ?? 0;
    const playheadFrame = Math.round(playheadSeconds * trim.framesPerSecond);
    return trim.snapTo(frame, [playheadFrame], isSnapOff);
  };
};

// The selected sound as the drag shows it: its moved edge, clamped the
// same way the commit clamps it.
const createShowSound = (
  trim: RegionTrimDraft,
  soundDraft: SoundEdgeMove | null,
) => {
  return (sound: FrameRange) => {
    const isDragged = soundDraft?.start === sound.start
      && soundDraft.end === sound.end;
    if (!soundDraft || !isDragged) return sound;
    const { frame } = moveSoundEdge(trim.regions, soundDraft, trim.totalFrames);
    if (soundDraft.edge === "start") return { ...sound, start: frame };
    return { ...sound, end: frame };
  };
};

type OnSelect = (selection: TrackSelection) => void;

// Commits a sound's drag as one undo step and selects what it became.
const commitSoundDraft = (
  trim: RegionTrimDraft,
  soundDraft: SoundEdgeMove | null,
  onSelect: OnSelect,
) => {
  if (!soundDraft) return;
  const action: TrimSoundAction = { type: "trimSound", ...soundDraft };
  trim.onEdit(action);
  const picked = findSoundTrimSelection(trim.regions, action, trim.totalFrames);
  if (picked) onSelect(picked);
};

// Trimming a silence or a sound: while a handle is dragged the regions are
// drawn with the trim applied through the same clamp the commit uses, so
// the preview never overlaps; release commits one undo step. The handle
// snaps to the playhead; neighbors are hard stops.
const useRegionTrimDraft = (trim: RegionTrimDraft): RegionTrimState => {
  const [draft, setDraft] = useState<TrimRequest | null>(null);
  const [soundDraft, setSoundDraft] = useState<SoundEdgeMove | null>(null);
  const [drawDraft, setDrawDraft] = useState<DrawDraft | null>(null);
  const snap = createSnap(trim);
  const drafts = { draft, soundDraft, drawDraft };
  const commit = () => {
    if (draft) trim.onEdit({ type: "trimRegion", ...draft });
    setDraft(null);
  };
  const commitSound = (onSelect: OnSelect) => {
    setSoundDraft(null);
    commitSoundDraft(trim, soundDraft, onSelect);
  };
  return {
    ...drafts,
    shownRegions: applyDrafts(trim.regions, drafts, trim.totalFrames),
    showSound: createShowSound(trim, soundDraft),
    preview: (request, isSnapOff) => {
      setDraft({ ...request, frame: snap(request.frame, isSnapOff) });
    },
    previewSound: (request, isSnapOff) => {
      setSoundDraft({ ...request, frame: snap(request.frame, isSnapOff) });
    },
    commit,
    commitSound,
    previewDraw: setDrawDraft,
    snap,
  };
};

export type { RegionTrimState };
export default useRegionTrimDraft;
