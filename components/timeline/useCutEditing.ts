import { useState } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import buildSequence, {
  type Sequence,
  type SequenceClip,
  type SequenceMode,
} from "@/lib/timeline/buildSequence";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import trimCut from "@/lib/timeline/trimCut";
import type { RegionEdge } from "@/lib/timeline/trimRegion";

type CutDraft = { index: number; edge: RegionEdge; frame: number } | null;
type Cuts = readonly FrameRange[] | null;

const applyDraft = (cuts: Cuts, draft: CutDraft, totalFrames: number) => {
  if (!cuts || !draft) return cuts;
  return trimCut(cuts, draft.index, draft.edge, draft.frame, totalFrames);
};

// Handles hand over sequence frames; the cut list holds file frames. The
// committed clip is the reference, so a ripple trim doesn't chase itself.
const toSourceFrame = (clip: SequenceClip, sequenceFrame: number) => {
  return clip.sourceStart + sequenceFrame - clip.sequenceStart;
};

const edgeFrame = (clip: SequenceClip, edge: RegionEdge) => {
  return edge === "start" ? clip.sourceStart : clip.sourceEnd;
};

type Edit = (action: TimelineAction) => void;
type TrimCut = (index: number, edge: RegionEdge, frame: number) => void;
type CutEditingState = {
  sequence: Sequence;
  draft: CutDraft;
  preview: TrimCut;
  commit: () => void;
  step: TrimCut;
};
type SetDraft = (draft: CutDraft) => void;

const createPreview = (committed: Sequence, setDraft: SetDraft) => {
  return (index: number, edge: RegionEdge, frame: number) => {
    const clip = committed.clips[index];
    if (clip) setDraft({ index, edge, frame: toSourceFrame(clip, frame) });
  };
};

const createStep = (committed: Sequence, onEdit: Edit) => {
  return (index: number, edge: RegionEdge, frames: number) => {
    const clip = committed.clips[index];
    if (!clip) return;
    const frame = edgeFrame(clip, edge) + frames;
    onEdit({
      type: "trimCut",
      index,
      edge,
      frame,
    });
  };
};

// Trimming clips after a cut: a draft while dragging (drawn through the
// same clamp as the commit), one undo step on release or per arrow key.
type CutEditing = {
  cuts: Cuts;
  mode: SequenceMode;
  totalFrames: number;
  onEdit: Edit;
};

const useCutEditing = (editing: CutEditing): CutEditingState => {
  const { cuts, mode, totalFrames, onEdit } = editing;
  const [draft, setDraft] = useState<CutDraft>(null);
  const committed = buildSequence(cuts, totalFrames, mode);
  const commit = () => {
    if (draft) onEdit({ type: "trimCut", ...draft });
    setDraft(null);
  };
  const shown = applyDraft(cuts, draft, totalFrames);
  return {
    sequence: buildSequence(shown, totalFrames, mode),
    draft,
    preview: createPreview(committed, setDraft),
    commit,
    step: createStep(committed, onEdit),
  };
};

export type { CutEditingState };
export default useCutEditing;
