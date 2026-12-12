import type { NleClip, NleCrossfade, NleTimeline } from "./toNleTimeline";
import type { XmlNode } from "./toXml";

import findFormatName from "./findFormatName";
import toXml from "./toXml";

type FrameSize = Readonly<{ width: number; height: number }>;

type FormatSpec = Readonly<{
  id: string;
  size: FrameSize;
  name: string | null;
}>;

type Formats = Readonly<{ nodes: XmlNode[]; sequence: string }>;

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
// Final Cut scales the file to fit.
const toFormats = (timeline: NleTimeline): Formats => {
  const size = timeline.video ?? hd;
  const own = findFormatName(timeline.rate, size);
  const file = toFormat(timeline, { id: "r1", size, name: own });
  const project = findFormatName(timeline.rate, hd);
  if (own || !project) return { nodes: [file], sequence: "r1" };
  const named = toFormat(timeline, { id: "r3", size: hd, name: project });
  return { nodes: [file, named], sequence: "r3" };
};

// The project audio rates Final Cut offers; the asset states the file's
// own rate either way, so another rate falls back to 48k.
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

// A clip on the spine, back to back with the one before.
const toSpineNode = (timeline: NleTimeline, clip: NleClip): XmlNode => {
  const time = (frames: number) => toTime(timeline, frames);
  const attributes = {
    name: timeline.name,
    offset: time(timeline.startFrame + clip.recordIn),
    start: time(timeline.startFrame + clip.sourceIn),
    duration: time(clip.sourceOut - clip.sourceIn),
    ref: "r2",
  };
  return { name: "asset-clip", attributes };
};

// Final Cut's own crossfade, as its export writes it (#135). It holds a
// video effect too, so it goes in a lane of sound alone.
const crossfadeEffects: XmlNode[] = [
  {
    name: "effect",
    attributes: {
      id: "r4",
      name: "Cross Dissolve",
      uid: "FxPlug:4731E73A-8DAC-4113-9A30-AE85B1761265",
    },
  },
  {
    name: "effect",
    attributes: { id: "r5", name: "Audio Crossfade", uid: "FFAudioTransition" },
  },
];

const toTransition = (
  timeline: NleTimeline,
  crossfade: NleCrossfade,
  shift: number,
): XmlNode => ({
  name: "transition",
  attributes: {
    name: "Cross Dissolve",
    offset: toTime(timeline, shift + crossfade.start),
    duration: toTime(timeline, crossfade.frames),
  },
  children: [
    {
      name: "filter-video",
      attributes: { ref: "r4", name: "Cross Dissolve" },
    },
    {
      name: "filter-audio",
      attributes: { ref: "r5", name: "Audio Crossfade" },
    },
  ],
});

// Shifted from the record place: by the start timecode in the main spine,
// and back to zero inside a lane, which counts from its own start.
const toClipTimes = (timeline: NleTimeline, clip: NleClip, shift: number) => ({
  ref: "r2",
  offset: toTime(timeline, shift + clip.recordIn),
  start: toTime(timeline, timeline.startFrame + clip.sourceIn),
  duration: toTime(timeline, clip.sourceOut - clip.sourceIn),
});

const toSoundItems = (timeline: NleTimeline, shift: number): XmlNode[] => {
  return timeline.clips.flatMap((clip) => {
    const times = toClipTimes(timeline, clip, shift);
    const audio = { name: "audio", attributes: { ...times, role: "dialogue" } };
    const crossfade = timeline.crossfades.find((fade) => {
      return fade.start + fade.frames / 2 === clip.recordIn;
    });
    if (!crossfade) return [audio];
    return [toTransition(timeline, crossfade, shift), audio];
  });
};

// The picture as plain cuts; the first clip holds the sound in a lane
// below it. The lane needs the project's format, or Final Cut drops every
// transition in it.
const toLanedItems = (timeline: NleTimeline, format: string): XmlNode[] => {
  const [first, ...rest] = timeline.clips;
  if (!first) return [];
  const video = (clip: NleClip): XmlNode => ({
    name: "video",
    attributes: toClipTimes(timeline, clip, timeline.startFrame),
  });
  const lane = {
    name: "spine",
    attributes: {
      lane: -1,
      offset: toTime(timeline, timeline.startFrame + first.sourceIn),
      format,
    },
    children: toSoundItems(timeline, -first.recordIn),
  };
  return [{ ...video(first), children: [lane] }, ...rest.map(video)];
};

const toPlainSpine = (timeline: NleTimeline) => {
  return timeline.clips.map((clip) => toSpineNode(timeline, clip));
};

const toSpine = (timeline: NleTimeline, format: string): XmlNode[] => {
  if (timeline.crossfades.length === 0) return toPlainSpine(timeline);
  if (!timeline.video) return toSoundItems(timeline, timeline.startFrame);
  return toLanedItems(timeline, format);
};

const toSequence = (timeline: NleTimeline, format: string): XmlNode => {
  const spine = toSpine(timeline, format);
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

// FCPXML for Final Cut Pro: one asset for the file, and a project whose
// spine holds each kept clip at its record place.
const writeFcpxml = (timeline: NleTimeline) => {
  const formats = toFormats(timeline);
  const effects = timeline.crossfades.length > 0 ? crossfadeEffects : [];
  const resources = [...formats.nodes, toAsset(timeline), ...effects];
  return toXml({
    name: "fcpxml",
    attributes: { version: "1.11" },
    children: [
      { name: "resources", children: resources },
      toLibrary(timeline, formats.sequence),
    ],
  }, "fcpxml");
};

export default writeFcpxml;
