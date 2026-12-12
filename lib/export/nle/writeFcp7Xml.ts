import type { NleClip, NleCrossfade, NleTimeline } from "./toNleTimeline";
import type { XmlNode } from "./toXml";

import framesToTimecode from "@/lib/timecode/framesToTimecode";
import getTimebase from "@/lib/timecode/getTimebase";

import toXml from "./toXml";

type ClipPlace = Readonly<{
  clip: NleClip;
  index: number;
  track: string;
}>;

const flag = (isOn: boolean) => (isOn ? "TRUE" : "FALSE");

// FCP7 counts 29.97 as timebase 30 marked NTSC.
const toRate = (timeline: NleTimeline): XmlNode => ({
  name: "rate",
  children: [
    { name: "timebase", children: getTimebase(timeline.rate) },
    { name: "ntsc", children: flag(timeline.rate.denominator === 1001) },
  ],
});

const toTimecode = (timeline: NleTimeline): XmlNode => {
  const dropFrame = timeline.isDropFrame;
  const text = framesToTimecode(timeline.startFrame, timeline.rate, {
    dropFrame,
  });
  return {
    name: "timecode",
    children: [
      toRate(timeline),
      { name: "string", children: text ?? "00:00:00:00" },
      { name: "frame", children: timeline.startFrame },
      { name: "displayformat", children: dropFrame ? "DF" : "NDF" },
    ],
  };
};

// An audio file's sequence still gets a frame size: Premiere finds no
// sequence in an XML without a video section.
const toCharacteristics = (timeline: NleTimeline): XmlNode => {
  const { width, height } = timeline.video ?? { width: 1920, height: 1080 };
  const children = [
    toRate(timeline),
    { name: "width", children: width },
    { name: "height", children: height },
  ];
  return { name: "samplecharacteristics", children };
};

const toVideoFormat = (timeline: NleTimeline): XmlNode[] => {
  if (!timeline.video) return [];
  return [{ name: "video", children: [toCharacteristics(timeline)] }];
};

// The file once in full (first clip), then by id. The browser never sees
// its folder, so the path is relative: beside the XML, it links on import.
const toFile = (timeline: NleTimeline, isFirst: boolean): XmlNode => {
  const id = { id: "file-1" };
  if (!isFirst) return { name: "file", attributes: id };
  const channels = { name: "channelcount", children: timeline.channels };
  const audio = { name: "audio", children: [channels] };
  const media = [...toVideoFormat(timeline), audio];
  const path = encodeURIComponent(timeline.fileName);
  return {
    name: "file",
    attributes: id,
    children: [
      { name: "name", children: timeline.fileName },
      { name: "pathurl", children: path },
      toRate(timeline),
      { name: "duration", children: timeline.sourceFrames },
      toTimecode(timeline),
      { name: "media", children: media },
    ],
  };
};

const toSourceTrack = (track: string): XmlNode[] => {
  if (track === "video") return [];
  const index = track.replace("audio-", "");
  return [{
    name: "sourcetrack",
    children: [
      { name: "mediatype", children: "audio" },
      { name: "trackindex", children: index },
    ],
  }];
};

const toTracks = (timeline: NleTimeline) => {
  const audio = timeline.channels >= 2 ? ["audio-1", "audio-2"] : ["audio-1"];
  return timeline.video ? ["video", ...audio] : audio;
};

// Premiere counts a track's transitions as items too, so a clip's place
// on the sound is its own number plus the crossfades before it.
const toClipIndex = (timeline: NleTimeline, place: ClipPlace) => {
  const { clip, index, track } = place;
  if (track === "video") return index + 1;
  const before = timeline.crossfades.filter((fade) => {
    return fade.start + fade.frames / 2 <= clip.recordIn;
  });
  return index + 1 + before.length;
};

const toLink = (timeline: NleTimeline, place: ClipPlace): XmlNode => {
  const { index, track } = place;
  const isVideo = track === "video";
  return {
    name: "link",
    children: [
      { name: "linkclipref", children: `${track}-${index + 1}` },
      { name: "mediatype", children: isVideo ? "video" : "audio" },
      { name: "trackindex", children: isVideo ? 1 : track.slice(-1) },
      { name: "clipindex", children: toClipIndex(timeline, place) },
    ],
  };
};

// Every piece of one clip names all its pieces, so the video and its
// audio move together in Premiere.
const toLinks = (timeline: NleTimeline, place: ClipPlace): XmlNode[] => {
  if (!timeline.video) return [];
  return toTracks(timeline).map((track) => {
    return toLink(timeline, { ...place, track });
  });
};

const findCrossfade = (timeline: NleTimeline, cut: number) => {
  return timeline.crossfades.find((fade) => {
    return fade.start + fade.frames / 2 === cut;
  });
};

// Record start and end, then source in and out. On the sound, an edge at
// a crossfade is -1, set by the transition, and in or out reaches under
// it by half its length: Premiere placed each clip 2 frames late without.
const toClipTimes = (timeline: NleTimeline, place: ClipPlace): XmlNode[] => {
  const { clip, track } = place;
  const end = clip.recordIn + clip.sourceOut - clip.sourceIn;
  const isSound = track !== "video";
  const fadeIn = isSound ? findCrossfade(timeline, clip.recordIn) : undefined;
  const fadeOut = isSound ? findCrossfade(timeline, end) : undefined;
  const under = (fade: NleCrossfade | undefined) => (fade?.frames ?? 0) / 2;
  return [
    { name: "start", children: fadeIn ? -1 : clip.recordIn },
    { name: "end", children: fadeOut ? -1 : end },
    { name: "in", children: clip.sourceIn - under(fadeIn) },
    { name: "out", children: clip.sourceOut + under(fadeOut) },
  ];
};

const toClipItem = (timeline: NleTimeline, place: ClipPlace): XmlNode => {
  const { index, track } = place;
  return {
    name: "clipitem",
    attributes: { id: `${track}-${index + 1}` },
    children: [
      { name: "name", children: timeline.fileName },
      { name: "enabled", children: "TRUE" },
      { name: "duration", children: timeline.sourceFrames },
      toRate(timeline),
      ...toClipTimes(timeline, place),
      toFile(timeline, index === 0 && track === toTracks(timeline)[0]),
      ...toSourceTrack(track),
      ...toLinks(timeline, place),
    ],
  };
};

// Premiere's constant-gain crossfade, the same blend as media exports,
// centered on the cut.
const toTransition = (
  timeline: NleTimeline,
  crossfade: NleCrossfade,
): XmlNode => ({
  name: "transitionitem",
  children: [
    toRate(timeline),
    { name: "start", children: crossfade.start },
    { name: "end", children: crossfade.start + crossfade.frames },
    { name: "alignment", children: "center" },
    {
      name: "effect",
      children: [
        { name: "name", children: "Cross Fade (0dB)" },
        { name: "effectid", children: "KGAudioTransCrossFade0dB" },
        { name: "effectcategory", children: "crossfade" },
        { name: "effecttype", children: "transition" },
        { name: "mediatype", children: "audio" },
      ],
    },
  ],
});

// Crossfades go on the sound only, so the picture keeps its cuts.
const toTrack = (timeline: NleTimeline, track: string): XmlNode => ({
  name: "track",
  children: timeline.clips.flatMap((clip, index) => {
    const item = toClipItem(timeline, { clip, index, track });
    const fade = track !== "video" && findCrossfade(timeline, clip.recordIn);
    return fade ? [toTransition(timeline, fade), item] : [item];
  }),
});

const toMedia = (timeline: NleTimeline): XmlNode[] => {
  const tracks = toTracks(timeline);
  const audioTracks = tracks.filter((track) => track !== "video");
  const audio = {
    name: "audio",
    children: audioTracks.map((track) => toTrack(timeline, track)),
  };
  const videoTrack = timeline.video ? [toTrack(timeline, "video")] : [];
  const format = { name: "format", children: [toCharacteristics(timeline)] };
  const video = { name: "video", children: [format, ...videoTrack] };
  return [video, audio];
};

// Premiere's FCP7 XML (xmeml 4): one sequence at the file's rate and start
// timecode, a video track and an audio track per channel (up to stereo).
const writeFcp7Xml = (timeline: NleTimeline) => {
  const sequence: XmlNode = {
    name: "sequence",
    attributes: { id: "sequence-1" },
    children: [
      { name: "name", children: `${timeline.name}-cut` },
      { name: "duration", children: timeline.recordFrames },
      toRate(timeline),
      toTimecode(timeline),
      { name: "media", children: toMedia(timeline) },
    ],
  };
  const root = {
    name: "xmeml",
    attributes: { version: 4 },
    children: [sequence],
  };
  return toXml(root, "xmeml");
};

export default writeFcp7Xml;
