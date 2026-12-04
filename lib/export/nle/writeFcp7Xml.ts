import type { NleClip, NleTimeline } from "./toNleTimeline";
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

const toLink = (track: string, index: number): XmlNode => {
  const isVideo = track === "video";
  return {
    name: "link",
    children: [
      { name: "linkclipref", children: `${track}-${index + 1}` },
      { name: "mediatype", children: isVideo ? "video" : "audio" },
      { name: "trackindex", children: isVideo ? 1 : track.slice(-1) },
      { name: "clipindex", children: index + 1 },
    ],
  };
};

// Every piece of one clip names all its pieces, so the video and its
// audio move together in Premiere.
const toLinks = (timeline: NleTimeline, index: number): XmlNode[] => {
  if (!timeline.video) return [];
  return toTracks(timeline).map((track) => toLink(track, index));
};

// Record start and end, then source in and out.
const toClipTimes = (clip: NleClip): XmlNode[] => {
  const end = clip.recordIn + clip.sourceOut - clip.sourceIn;
  return [
    { name: "start", children: clip.recordIn },
    { name: "end", children: end },
    { name: "in", children: clip.sourceIn },
    { name: "out", children: clip.sourceOut },
  ];
};

const toClipItem = (timeline: NleTimeline, place: ClipPlace): XmlNode => {
  const { clip, index, track } = place;
  return {
    name: "clipitem",
    attributes: { id: `${track}-${index + 1}` },
    children: [
      { name: "name", children: timeline.fileName },
      { name: "enabled", children: "TRUE" },
      { name: "duration", children: timeline.sourceFrames },
      toRate(timeline),
      ...toClipTimes(clip),
      toFile(timeline, index === 0 && track === toTracks(timeline)[0]),
      ...toSourceTrack(track),
      ...toLinks(timeline, index),
    ],
  };
};

const toTrack = (timeline: NleTimeline, track: string): XmlNode => ({
  name: "track",
  children: timeline.clips.map((clip, index) => {
    return toClipItem(timeline, { clip, index, track });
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
