import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { SequenceMode } from "@/lib/timeline/buildSequence";
import type { Crossfades, SampleRange } from "./planCrossfades";
import type { GapRole, GapSegment } from "./planGapFades";

import alignAudioFilter from "@/lib/media/alignAudioFilter";

import planCrossfades from "./planCrossfades";
import planGapFades from "./planGapFades";
import sampleAtFrameStart from "./sampleAtFrameStart";

type CutSource = Readonly<{
  rate: FrameRate;
  isVariableFrameRate: boolean;
  sampleRate: number;
  // Samples the audio starts after the first frame.
  audioOffset: number;
  hasVideo: boolean;
  mode: SequenceMode;
  // Fade audio at cuts (#4); off writes exactly the graph from before it.
  fades: boolean;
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

// Frame numbers stand for times only at a steady rate. A picture whose
// rate varies is evened out to its average first, repeating or dropping
// frames, so each cut falls where the sound's does.
const toPicture = ({ rate, isVariableFrameRate }: CutSource): StreamKind => {
  if (!isVariableFrameRate) return video;
  const steady = `fps=${rate.numerator}/${rate.denominator}`;
  const evened = `${video.restart},${steady},`;
  return { ...video, input: `${video.input}${evened}` };
};

// Samples count from the first frame, so a sound that starts before or
// after it is lined up first.
const toSound = ({ audioOffset }: CutSource): StreamKind => {
  const align = alignAudioFilter(audioOffset);
  return align ? { ...audio, input: `${audio.input}${align},` } : audio;
};

// With gaps the audio keeps every piece, in order, and the removed ones
// are silenced: muting by sample edges, not by timestamps, stays exact
// (a volume filter's time switch acts on whole audio frames).
const muteStream = (
  sound: StreamKind,
  points: readonly number[],
  kept: readonly FrameRange[],
) => {
  const pieces = [...points, null].map((_, index) => `[a${index}]`);
  const split = `${sound.input}${audio.splitter}=${points.join("|")}`;
  const quieted = pieces.map((piece, index) => {
    const mute = isKeptPiece(index, kept) ? "" : "volume=0,";
    return `${piece}${mute}${audio.restart}${piece.replace("]", "k]")}`;
  });
  const restarted = pieces.map((piece) => piece.replace("]", "k]")).join("");
  const join = `concat=n=${pieces.length}:${audio.concat}[a]`;
  return [`${split}${pieces.join("")}`, ...quieted, `${restarted}${join}`];
};

// A fade counts samples from its piece's start, so it follows the restart.
const shapeGapPiece = (role: GapRole, length: number) => {
  if (role === "mute") return `volume=0,${audio.restart}`;
  if (role === "kept") return audio.restart;
  const direction = role === "fadeOut" ? "out" : "in";
  return `${audio.restart},afade=t=${direction}:ns=${length}`;
};

// Leave gaps with fades: the same pieces in order, the removed ones muted
// or fading, so the length never changes.
const fadeGapStream = (
  sound: StreamKind,
  segments: readonly GapSegment[],
) => {
  const ends = segments.flatMap(({ end }) => (end === null ? [] : [end]));
  const pieces = segments.map((_, index) => `[a${index}]`);
  const split = `${sound.input}${audio.splitter}=${ends.join("|")}`;
  const shaped = segments.map((segment, index) => {
    const start = ends[index - 1] ?? 0;
    const length = (segment.end ?? start) - start;
    const shape = shapeGapPiece(segment.role, length);
    return `[a${index}]${shape}[a${index}k]`;
  });
  const restarted = pieces.map((piece) => piece.replace("]", "k]")).join("");
  const join = `concat=n=${pieces.length}:${audio.concat}[a]`;
  return [`${split}${pieces.join("")}`, ...shaped, `${restarted}${join}`];
};

// Leave gaps: every frame of the picture, untouched in length, with the
// removed parts' audio muted, or faded out and in with fades on.
const buildGapFilter = (
  samples: readonly number[],
  kept: readonly FrameRange[],
  source: CutSource,
) => {
  const sound = toSound(source);
  const audioPart = source.fades
    ? fadeGapStream(sound, planGapFades(kept, source))
    : muteStream(sound, samples, kept);
  if (!source.hasVideo) return audioPart.join(";");
  return ["[0:v:0]setpts=PTS-STARTPTS[v]", ...audioPart].join(";");
};

// Picks these ranges (in order, apart) out of one copy of the audio, the
// way cutStream picks kept pieces: [<name>0], [<name>1]…, each from 0.
const pickRanges = (name: string, ranges: readonly SampleRange[]) => {
  const edges = ranges.flatMap(({ start, end }) => [start, end]);
  const points = edges.filter((point) => point > 0);
  const firstPicked = ranges[0]?.start === 0 ? 0 : 1;
  const outputs = [...points, null].map((_, index) => `[${name}p${index}]`);
  const split = `[${name}]${audio.splitter}=${points.join("|")}`;
  const routed = outputs.map((piece, index) => {
    if (index % 2 !== firstPicked) return `${piece}${audio.sink}`;
    const place = (index - firstPicked) / 2;
    return `${piece}${audio.restart}[${name}${place}]`;
  });
  return [`${split}${outputs.join("")}`, ...routed];
};

// Fades out the one side and in the other over the same samples, linear
// on both (constant gain), and sums them. amix leaves no usable
// timestamps, so the mix is stamped again by its sample count.
// Labeled by its join: [m2] blends the cut after body 2.
const mixBlend = (picked: number, join: number, length: number) => {
  const sum = "amix=inputs=2:duration=longest:normalize=0";
  return [
    `[out${picked}]afade=t=out:ns=${length}[fo${join}]`,
    `[into${picked}]afade=t=in:ns=${length}[fi${join}]`,
    `[fo${join}][fi${join}]${sum},asetpts=N/SR/TB[m${join}]`,
  ];
};

// Ripple with fades: the bodies, the outgoing ends and the incoming starts
// each come from their own copy of the audio, since a blend reads frames
// on both sides of a cut. acrossfade isn't used: in ffmpeg 6.1 it drops
// the pieces after the first when they come from asegment or the graph
// has video. Each copy streams once, in order, so memory stays flat.
const crossfadeStream = (sound: StreamKind, plan: Crossfades) => {
  const { bodies, blends } = plan;
  const joins = blends.flatMap((blend, join) => {
    return blend ? [{ blend, join }] : [];
  });
  const mixes = joins.flatMap(({ blend, join }, picked) => {
    return mixBlend(picked, join, blend.out.end - blend.out.start);
  });
  const order = bodies.flatMap((_, index) => {
    const body = `[body${index}]`;
    return blends[index] ? [body, `[m${index}]`] : [body];
  });
  return [
    `${sound.input}asplit=3[body][out][into]`,
    ...pickRanges("body", bodies),
    ...pickRanges("out", joins.map(({ blend }) => blend.out)),
    ...pickRanges("into", joins.map(({ blend }) => blend.into)),
    ...mixes,
    `${order.join("")}concat=n=${order.length}:${audio.concat}[a]`,
  ];
};

const rippleAudio = (
  samples: readonly number[],
  kept: readonly FrameRange[],
  source: CutSource,
) => {
  const plan = planCrossfades(kept, source);
  const hasBlends = plan.blends.some(Boolean);
  const sound = toSound(source);
  if (!source.fades || !hasBlends) return cutStream(sound, samples, kept);
  return crossfadeStream(sound, plan);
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
  const { mode } = source;
  if (mode === "gaps") return buildGapFilter(samples, kept, source);
  const audioPart = rippleAudio(samples, kept, source);
  if (!source.hasVideo) return audioPart.join(";");
  const videoPart = cutStream(toPicture(source), edges, kept);
  return [...videoPart, ...audioPart].join(";");
};

export default buildCutFilter;
