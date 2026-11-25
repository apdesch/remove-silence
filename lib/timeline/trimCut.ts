import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { RegionEdge } from "./trimRegion";

type CutEdgeMove = Readonly<{ index: number; edge: RegionEdge; frame: number }>;

// A clip edge after a cut, in file frames. It can grow only into material no
// other clip uses (the removed silence beside it) and keeps at least a frame.
const findCutLimits = (
  cuts: readonly FrameRange[],
  index: number,
  totalFrames: number,
) => {
  const cut = cuts[index];
  if (!cut) return null;
  const earliestStart = cuts[index - 1]?.end ?? 0;
  const latestEnd = cuts[index + 1]?.start ?? totalFrames;
  return { cut, earliestStart, latestEnd };
};

const moveCutEdge = (
  limits: { cut: FrameRange; earliestStart: number; latestEnd: number },
  edge: RegionEdge,
  frame: number,
): FrameRange => {
  const { cut, earliestStart, latestEnd } = limits;
  const whole = Math.round(frame);
  if (edge === "start") {
    const start = Math.min(Math.max(whole, earliestStart), cut.end - 1);
    return { start, end: cut.end };
  }
  const end = Math.min(Math.max(whole, cut.start + 1), latestEnd);
  return { start: cut.start, end };
};

const trimCut = (
  cuts: readonly FrameRange[],
  move: CutEdgeMove,
  totalFrames: number,
): readonly FrameRange[] => {
  const { index, edge, frame } = move;
  const limits = findCutLimits(cuts, index, totalFrames);
  if (!limits) return cuts;
  const moved = moveCutEdge(limits, edge, frame);
  const { cut } = limits;
  const isSame = moved.start === cut.start && moved.end === cut.end;
  if (isSame) return cuts;
  return cuts.map((cut, position) => (position === index ? moved : cut));
};

export default trimCut;
