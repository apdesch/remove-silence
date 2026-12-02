import type { NleClip, NleTimeline } from "./toNleTimeline";
import toXml, { type XmlNode } from "./toXml";

type SpineItem = Readonly<{ clip: NleClip | null; from: number; to: number }>;

// FCPXML times are exact fractions of a second: frames × the frame
// duration, so 29.97 never rounds.
const toTime = (timeline: NleTimeline, frames: number) => {
  if (frames === 0) return "0s";
  const { numerator, denominator } = timeline.rate;
  return `${frames * denominator}/${numerator}s`;
};

const toFormat = (timeline: NleTimeline): XmlNode => {
  const { numerator, denominator } = timeline.rate;
  const size = timeline.video ?? { width: 1920, height: 1080 };
  return {
    name: "format",
    attributes: {
      id: "r1",
      frameDuration: `${denominator}/${numerator}s`,
      width: size.width,
      height: size.height,
    },
  };
};

const toAssetMedia = (timeline: NleTimeline) => {
  const hasVideo = timeline.video !== null;
  return {
    hasVideo: hasVideo ? "1" : "0",
    hasAudio: "1",
    ...(hasVideo ? { format: "r1" } : {}),
    audioSources: "1",
    audioChannels: timeline.channels,
    audioRate: "48000",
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

const toSequence = (timeline: NleTimeline): XmlNode => {
  const spine = toSpineItems(timeline).map((item) => {
    return toSpineNode(timeline, item);
  });
  return {
    name: "sequence",
    attributes: {
      format: "r1",
      duration: toTime(timeline, timeline.recordFrames),
      tcStart: toTime(timeline, timeline.startFrame),
      tcFormat: timeline.isDropFrame ? "DF" : "NDF",
      audioLayout: timeline.channels >= 2 ? "stereo" : "mono",
      audioRate: "48k",
    },
    children: [{ name: "spine", children: spine }],
  };
};

const toLibrary = (timeline: NleTimeline): XmlNode => {
  const title = `${timeline.name}-cut`;
  const project = {
    name: "project",
    attributes: { name: title },
    children: [toSequence(timeline)],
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
const writeFcpxml = (timeline: NleTimeline, version: string) => {
  const resources = [toFormat(timeline), toAsset(timeline)];
  return toXml({
    name: "fcpxml",
    attributes: { version },
    children: [
      { name: "resources", children: resources },
      toLibrary(timeline),
    ],
  }, "fcpxml");
};

export default writeFcpxml;
