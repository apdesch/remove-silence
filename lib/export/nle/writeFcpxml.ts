import type { NleClip, NleTimeline } from "./toNleTimeline";
import type { XmlNode } from "./toXml";

import findFormatName from "./findFormatName";
import toXml from "./toXml";

type SpineItem = Readonly<{ clip: NleClip | null; from: number; to: number }>;
type FrameSize = Readonly<{ width: number; height: number }>;

type FormatSpec = Readonly<{
  id: string;
  size: FrameSize;
  name: string | null;
}>;

type Formats = Readonly<{ nodes: XmlNode[]; sequence: string }>;
// The version an app reads, and whether its project needs a named format.
type FcpxmlApp = Readonly<{ version: string; namesFormats: boolean }>;

const hd: FrameSize = { width: 1920, height: 1080 };

// FCPXML times are exact fractions of a second: frames × the frame
// duration, so 29.97 never rounds.
const toTime = (timeline: NleTimeline, frames: number) => {
  if (frames === 0) return "0s";
  const { numerator, denominator } = timeline.rate;
  return `${frames * denominator}/${numerator}s`;
};

const toFormat = (timeline: NleTimeline, spec: FormatSpec): XmlNode => {
  const { numerator, denominator } = timeline.rate;
  return {
    name: "format",
    attributes: {
      id: spec.id,
      ...(spec.name ? { name: spec.name } : {}),
      frameDuration: `${denominator}/${numerator}s`,
      width: spec.size.width,
      height: spec.size.height,
    },
  };
};

// Final Cut takes only its standard formats for a project ("Encountered
// an unexpected value" on a 640x360 sequence). A file of another size
// keeps its own format, and the project gets a named 1080p one, which
// Final Cut scales the file to fit. Resolve reads the plain format.
const toNamedFormats = (timeline: NleTimeline): Formats => {
  const size = timeline.video ?? hd;
  const own = findFormatName(timeline.rate, size);
  const file = toFormat(timeline, { id: "r1", size, name: own });
  const project = findFormatName(timeline.rate, hd);
  if (own || !project) return { nodes: [file], sequence: "r1" };
  const named = toFormat(timeline, { id: "r3", size: hd, name: project });
  return { nodes: [file, named], sequence: "r3" };
};

const toFormats = (timeline: NleTimeline, app: FcpxmlApp): Formats => {
  if (app.namesFormats) return toNamedFormats(timeline);
  const size = timeline.video ?? hd;
  const file = toFormat(timeline, { id: "r1", size, name: null });
  return { nodes: [file], sequence: "r1" };
};

// The project audio rates Final Cut and Resolve offer; the asset states
// the file's own rate either way, so another rate falls back to 48k.
const projectRates = new Map([
  [32_000, "32k"],
  [44_100, "44.1k"],
  [48_000, "48k"],
  [88_200, "88.2k"],
  [96_000, "96k"],
  [176_400, "176.4k"],
  [192_000, "192k"],
]);

const toProjectRate = (sampleRate: number) => {
  return projectRates.get(sampleRate) ?? "48k";
};

const toAssetMedia = (timeline: NleTimeline) => {
  const hasVideo = timeline.video !== null;
  return {
    hasVideo: hasVideo ? "1" : "0",
    hasAudio: "1",
    ...(hasVideo ? { format: "r1" } : {}),
    audioSources: "1",
    audioChannels: timeline.channels,
    audioRate: timeline.sampleRate,
  };
};

// The browser never sees the original's folder. A relative URL resolves
// against the FCPXML's own folder, so saved beside the original it links
// on import; "file:///name" pointed at the root of the disk instead.
const toAsset = (timeline: NleTimeline): XmlNode => {
  const src = encodeURIComponent(timeline.fileName);
  return {
    name: "asset",
    attributes: {
      id: "r2",
      name: timeline.name,
      start: toTime(timeline, timeline.startFrame),
      duration: toTime(timeline, timeline.sourceFrames),
      ...toAssetMedia(timeline),
    },
    children: [{
      name: "media-rep",
      attributes: { kind: "original-media", src },
    }],
  };
};

// A spine has no holes: with gaps, the stretches between clips are <gap>s.
const recordEnd = (clip: NleClip) => {
  return clip.recordIn + clip.sourceOut - clip.sourceIn;
};

const toSpineItems = (timeline: NleTimeline): SpineItem[] => {
  return timeline.clips.flatMap((clip, index) => {
    const previous = timeline.clips[index - 1];
    const at = previous ? recordEnd(previous) : 0;
    const item = { clip, from: clip.recordIn, to: recordEnd(clip) };
    const gap = { clip: null, from: at, to: clip.recordIn };
    return clip.recordIn > at ? [gap, item] : [item];
  });
};

const toSpineNode = (timeline: NleTimeline, item: SpineItem): XmlNode => {
  const time = (frames: number) => toTime(timeline, frames);
  const sourceIn = item.clip?.sourceIn ?? 0;
  const attributes = {
    name: timeline.name,
    offset: time(timeline.startFrame + item.from),
    start: time(timeline.startFrame + sourceIn),
    duration: time(item.to - item.from),
  };
  const gap = { name: "gap", attributes: { ...attributes, name: "Gap" } };
  if (!item.clip) return gap;
  return { name: "asset-clip", attributes: { ...attributes, ref: "r2" } };
};

const toSequence = (timeline: NleTimeline, format: string): XmlNode => {
  const spine = toSpineItems(timeline).map((item) => {
    return toSpineNode(timeline, item);
  });
  return {
    name: "sequence",
    attributes: {
      format,
      duration: toTime(timeline, timeline.recordFrames),
      tcStart: toTime(timeline, timeline.startFrame),
      tcFormat: timeline.isDropFrame ? "DF" : "NDF",
      audioLayout: timeline.channels >= 2 ? "stereo" : "mono",
      audioRate: toProjectRate(timeline.sampleRate),
    },
    children: [{ name: "spine", children: spine }],
  };
};

const toLibrary = (timeline: NleTimeline, format: string): XmlNode => {
  const title = `${timeline.name}-cut`;
  const project = {
    name: "project",
    attributes: { name: title },
    children: [toSequence(timeline, format)],
  };
  const event = {
    name: "event",
    attributes: { name: title },
    children: [project],
  };
  return { name: "library", children: [event] };
};

// FCPXML for DaVinci Resolve and Final Cut Pro, which differ in the
// version they read: one asset for the file, and a project whose spine
// holds each kept clip at its record place.
const writeFcpxml = (timeline: NleTimeline, app: FcpxmlApp) => {
  const formats = toFormats(timeline, app);
  const resources = [...formats.nodes, toAsset(timeline)];
  return toXml({
    name: "fcpxml",
    attributes: { version: app.version },
    children: [
      { name: "resources", children: resources },
      toLibrary(timeline, formats.sequence),
    ],
  }, "fcpxml");
};

export type { FcpxmlApp };
export default writeFcpxml;
