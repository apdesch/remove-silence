import type { NleClip, NleTimeline } from "./toNleTimeline";

import framesToTimecode from "@/lib/timecode/framesToTimecode";

// CMX3600 reel names are at most 8 characters of letters, digits and _.
const toReel = (fileName: string) => {
  const base = fileName.replace(/\.[^.]*$/, "").toUpperCase();
  const reel = base.replace(/[^A-Z0-9]/g, "_").slice(0, 8);
  return reel || "AX";
};

// Video with stereo is AA/V; B is video with one audio channel.
const toTrack = (timeline: NleTimeline) => {
  const isStereo = timeline.channels >= 2;
  if (!timeline.video) return isStereo ? "AA" : "A";
  return isStereo ? "AA/V" : "B";
};

// EDL comments are one line each.
const toComment = (text: string) => text.replace(/[\r\n]+/g, " ");

const toTimecode = (timeline: NleTimeline, frame: number) => {
  const dropFrame = timeline.isDropFrame;
  const total = timeline.startFrame + frame;
  return framesToTimecode(total, timeline.rate, { dropFrame }) ?? "";
};

// Source in and out, then record in and out.
const formatTimes = (timeline: NleTimeline, clip: NleClip) => {
  const length = clip.sourceOut - clip.sourceIn;
  const frames = [
    clip.sourceIn,
    clip.sourceOut,
    clip.recordIn,
    clip.recordIn + length,
  ];
  return frames.map((frame) => toTimecode(timeline, frame)).join(" ");
};

const formatEvent = (
  timeline: NleTimeline,
  clip: NleClip,
  index: number,
) => {
  const number = String(index + 1).padStart(3, "0");
  const reel = toReel(timeline.fileName).padEnd(8);
  const times = formatTimes(timeline, clip);
  const name = toComment(timeline.fileName);
  return [
    `${number}  ${reel} ${toTrack(timeline).padEnd(5)} C        ${times}`,
    `* FROM CLIP NAME: ${name}`,
    `* SOURCE FILE: ${name}`,
  ].join("\n");
};

// A CMX3600 EDL, which every editor reads (Avid's own interchange): one
// cut event per kept clip, timecodes from the file's start timecode.
const writeEdl = (timeline: NleTimeline) => {
  const frameMode = timeline.isDropFrame ? "DROP FRAME" : "NON-DROP FRAME";
  const events = timeline.clips.map((clip, index) => {
    return formatEvent(timeline, clip, index);
  });
  const title = toComment(`${timeline.name}-cut`).slice(0, 70);
  return [`TITLE: ${title}`, `FCM: ${frameMode}`, "", ...events, ""]
    .join("\n");
};

export default writeEdl;
