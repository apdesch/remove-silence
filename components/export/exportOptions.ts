import type { MediaFormat } from "@/lib/export/chooseEncoding";
import type { NleTimeline } from "@/lib/export/nle/toNleTimeline";
import type { FcpxmlApp } from "@/lib/export/nle/writeFcpxml";

import writeEdl from "@/lib/export/nle/writeEdl";
import writeFcp7Xml from "@/lib/export/nle/writeFcp7Xml";
import writeFcpxml from "@/lib/export/nle/writeFcpxml";
import writeOtio from "@/lib/export/nle/writeOtio";

type FormatOption = Readonly<{
  id: string;
  format: MediaFormat;
  label: string;
  hint: string;
  buttonLabel: string;
}>;

type EditorOption = Readonly<{
  id: string;
  label: string;
  buttonLabel: string;
  extension: string;
  write: (timeline: NleTimeline) => string;
}>;

// DESIGN_SPEC §10: named for what people know, one short hint each. The
// button label is what the split button says once it was last used.
const videoFormats: readonly FormatOption[] = [
  {
    id: "source",
    format: "source",
    label: "Same as source",
    hint: "Same format as your file",
    buttonLabel: "Export same format",
  },
  {
    id: "mp4",
    format: "mp4",
    label: "MP4",
    hint: "Plays almost anywhere",
    buttonLabel: "Export MP4",
  },
  {
    id: "mov",
    format: "mov",
    label: "QuickTime",
    hint: "For editing",
    buttonLabel: "Export QuickTime",
  },
];

const audioFormats: readonly FormatOption[] = [
  {
    id: "wav",
    format: "wav",
    label: "WAV",
    hint: "Uncompressed",
    buttonLabel: "Export WAV",
  },
  {
    id: "mp3",
    format: "mp3",
    label: "MP3",
    hint: "Plays almost anywhere",
    buttonLabel: "Export MP3",
  },
  {
    id: "ogg",
    format: "ogg",
    label: "Ogg",
    hint: "Smaller file",
    buttonLabel: "Export Ogg",
  },
];

// No file types here: each editor gets the format it imports best.
// Final Cut reads a newer FCPXML than Resolve and needs a named project
// format.
const resolveApp: FcpxmlApp = { version: "1.9", namesFormats: false };
const finalCutApp: FcpxmlApp = { version: "1.11", namesFormats: true };

const editorFormats: readonly EditorOption[] = [
  {
    id: "premiere",
    label: "Adobe Premiere Pro",
    buttonLabel: "Export to Premiere",
    extension: "xml",
    write: writeFcp7Xml,
  },
  {
    id: "resolve",
    label: "DaVinci Resolve",
    buttonLabel: "Export to Resolve",
    extension: "fcpxml",
    write: (timeline) => writeFcpxml(timeline, resolveApp),
  },
  {
    id: "finalcut",
    label: "Final Cut Pro",
    buttonLabel: "Export to Final Cut",
    extension: "fcpxml",
    write: (timeline) => writeFcpxml(timeline, finalCutApp),
  },
  {
    id: "avid",
    label: "Avid Media Composer",
    buttonLabel: "Export to Avid",
    extension: "edl",
    write: writeEdl,
  },
  {
    id: "otio",
    label: "OpenTimelineIO",
    buttonLabel: "Export OTIO",
    extension: "otio",
    write: writeOtio,
  },
];

export type { EditorOption, FormatOption };
const exportOptions = { videoFormats, audioFormats, editorFormats };

export default exportOptions;
