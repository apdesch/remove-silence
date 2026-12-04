import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { SequenceMode } from "@/lib/timeline/buildSequence";

import sampleAtFrameStart from "./sampleAtFrameStart";

type CutSource = Readonly<{
  rate: FrameRate;
  sampleRate: number;
  hasVideo: boolean;
  mode: SequenceMode;
}>;
type StreamKind = Readonly<{
  input: string;
  splitter: string;
  sink: string;
  restart: string;
  label: string;
  concat: string;
}>;

const video: StreamKind = {
  input: "[0:v:0]",
  splitter: "segment=frames",
  sink: "nullsink",
  restart: "setpts=PTS-STARTPTS",
  label: "v",
  concat: "v=1:a=0",
};
const audio: StreamKind = {
  input: "[0:a:0]",
  splitter: "asegment=samples",
  sink: "anullsink",
  restart: "asetpts=PTS-STARTPTS",
  label: "a",
  concat: "v=0:a=1",
};

// Every edge between kept and removed after the file's start; piece 0
// runs up to the first edge, and the pieces alternate from there.
const listEdges = (kept: readonly FrameRange[]) => {
  const edges = kept.flatMap(({ start, end }) => [start, end]);
  return edges.filter((edge) => edge > 0);
};

const isKeptPiece = (index: number, kept: readonly FrameRange[]) => {
  const firstKept = kept[0]?.start === 0 ? 0 : 1;
  return index % 2 === firstKept;
};

// Splits one stream into consecutive pieces at its edges (frames or
// samples), sends the removed pieces to a sink and joins the kept ones in
// order. Pieces arrive in order, so nothing waits in memory. Each kept
// piece restarts at 0, or concat would keep the removed time as a gap.
const cutStream = (
  kind: StreamKind,
  points: readonly number[],
  kept: readonly FrameRange[],
) => {
  const pieces = [...points, null].map((_, index) => `[${kind.label}${index}]`);
  const split = `${kind.input}${kind.splitter}=${points.join("|")}`;
  const keptPieces = pieces.filter((_, index) => isKeptPiece(index, kept));
  const removed = pieces.filter((_, index) => !isKeptPiece(index, kept));
  const restarted = keptPieces.map((piece) => piece.replace("]", "k]"));
  const join = `concat=n=${keptPieces.length}:${kind.concat}[${kind.label}]`;
  return [
    `${split}${pieces.join("")}`,
    ...removed.map((piece) => `${piece}${kind.sink}`),
    ...keptPieces.map((piece, index) => {
      return `${piece}${kind.restart}${restarted[index]}`;
    }),
    `${restarted.join("")}${join}`,
  ];
};

// With gaps the audio keeps every piece, in order, and the removed ones
// are silenced: muting by sample edges, not by timestamps, stays exact
// (a volume filter's time switch acts on whole audio frames).
const muteStream = (points: readonly number[], kept: readonly FrameRange[]) => {
  const pieces = [...points, null].map((_, index) => `[a${index}]`);
  const split = `${audio.input}${audio.splitter}=${points.join("|")}`;
  const quieted = pieces.map((piece, index) => {
    const mute = isKeptPiece(index, kept) ? "" : "volume=0,";
    return `${piece}${mute}${audio.restart}${piece.replace("]", "k]")}`;
  });
  const restarted = pieces.map((piece) => piece.replace("]", "k]")).join("");
  const join = `concat=n=${pieces.length}:${audio.concat}[a]`;
  return [`${split}${pieces.join("")}`, ...quieted, `${restarted}${join}`];
};

// Leave gaps: every frame of the picture, untouched in length, with the
// removed parts' audio muted.
const buildGapFilter = (
  samples: readonly number[],
  kept: readonly FrameRange[],
  hasVideo: boolean,
) => {
  const audioPart = muteStream(samples, kept);
  if (!hasVideo) return audioPart.join(";");
  return ["[0:v:0]null[v]", ...audioPart].join(";");
};

// The filter graph keeping only these ranges (tidied, in frames), with
// video cut at exact frames and audio at each frame's first sample. Video
// and audio are joined by separate concats, since one shared concat pads
// audio with silence to its guess at each video piece's length.
const buildCutFilter = (kept: readonly FrameRange[], source: CutSource) => {
  const edges = listEdges(kept);
  const samples = edges.map((edge) => {
    return sampleAtFrameStart(edge, source.rate, source.sampleRate);
  });
  const { mode, hasVideo } = source;
  if (mode === "gaps") return buildGapFilter(samples, kept, hasVideo);
  const audioPart = cutStream(audio, samples, kept);
  if (!source.hasVideo) return audioPart.join(";");
  return [...cutStream(video, edges, kept), ...audioPart].join(";");
};

export default buildCutFilter;
