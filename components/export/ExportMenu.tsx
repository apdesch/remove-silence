"use client";

import type { FC } from "react";
import { Download } from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import DropdownMenuContent from "@/components/ui/DropdownMenuContent";
import DropdownMenuLabel from "@/components/ui/DropdownMenuLabel";
import DropdownMenuSeparator from "@/components/ui/DropdownMenuSeparator";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { MediaFormat } from "@/lib/export/chooseEncoding";
import type { EditorFrameRate } from "@/lib/export/nle/editorFrameRates";
import type { NleTimeline } from "@/lib/export/nle/toNleTimeline";
import writeEdl from "@/lib/export/nle/writeEdl";
import writeFcp7Xml from "@/lib/export/nle/writeFcp7Xml";
import writeFcpxml from "@/lib/export/nle/writeFcpxml";
import writeOtio from "@/lib/export/nle/writeOtio";
import type { SequenceMode } from "@/lib/timeline/buildSequence";
import downloadText from "./downloadText";
import EditorFrameRateMenu from "./EditorFrameRateMenu";
import ExportProgress from "./ExportProgress";
import useEditorFrameRate from "./useEditorFrameRate";
import useMediaExport from "./useMediaExport";

type ExportMenuProps = {
  mediaId: string;
  hasVideo: boolean;
  mode: SequenceMode;
  kept: readonly FrameRange[];
  // Built when chosen, from the timeline as it is then; an audio file goes
  // on the chosen editor rate.
  readTimeline: (editorRate: EditorFrameRate) => NleTimeline;
};
type EditorOption = {
  label: string;
  extension: string;
  write: (timeline: NleTimeline) => string;
};
type FormatOption = { format: MediaFormat; label: string; hint: string };

// DESIGN_SPEC §10: named for what people know, one short hint each.
const videoFormats: readonly FormatOption[] = [
  {
    format: "source",
    label: "Same as source",
    hint: "Same format as your file",
  },
  { format: "mp4", label: "MP4", hint: "Plays almost anywhere" },
  { format: "mov", label: "QuickTime", hint: "For editing" },
];
const audioFormats: readonly FormatOption[] = [
  { format: "wav", label: "WAV", hint: "Uncompressed" },
  { format: "mp3", label: "MP3", hint: "Plays almost anywhere" },
  { format: "ogg", label: "Ogg", hint: "Smaller file" },
];

// No file types here: each editor gets the format it imports best.
const editorFormats: readonly EditorOption[] = [
  { label: "Adobe Premiere Pro", extension: "xml", write: writeFcp7Xml },
  {
    label: "DaVinci Resolve",
    extension: "fcpxml",
    write: (timeline) => writeFcpxml(timeline, "1.9"),
  },
  // Current Final Cut Pro reads FCPXML, at a newer version than Resolve.
  {
    label: "Final Cut Pro",
    extension: "fcpxml",
    write: (timeline) => writeFcpxml(timeline, "1.11"),
  },
  { label: "Avid Media Composer", extension: "edl", write: writeEdl },
  { label: "OpenTimelineIO", extension: "otio", write: writeOtio },
];

const saveForEditor = (option: EditorOption, timeline: NleTimeline) => {
  const fileName = `${timeline.name}-cut.${option.extension}`;
  downloadText(fileName, option.write(timeline), "text/plain");
};

const triggerClassName = "inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";
const itemClassName = "flex h-8 cursor-default items-center justify-between gap-6 rounded-sm px-2 text-sm text-foreground outline-none data-[highlighted]:bg-muted pointer-coarse:h-11";

const ExportMenu: FC<ExportMenuProps> = ({
  mediaId,
  hasVideo,
  mode,
  kept,
  readTimeline,
}) => {
  const { state, start, cancel, dismiss } = useMediaExport(mediaId);
  const { editorRate, chooseRate } = useEditorFrameRate();
  if (state.status !== "idle") {
    const retry = () => {
      if (state.status === "failed") start(state.request);
    };
    return (
      <ExportProgress
        state={state}
        onCancel={cancel}
        onRetry={retry}
        onDismiss={dismiss}
      />
    );
  }
  const renderItem = ({ format, label, hint }: FormatOption) => (
    <DropdownMenu.Item
      key={format}
      className={itemClassName}
      onSelect={() => start({
 format, label, mode, kept,
})}
    >
      {label}
      <span className="text-xs text-muted-foreground">{hint}</span>
    </DropdownMenu.Item>
  );
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className={triggerClassName}>
        <Download className="size-4" aria-hidden />
        <span className="max-sm:sr-only">Export</span>
      </DropdownMenu.Trigger>
      <DropdownMenuContent align="end">
        {hasVideo && (
          <>
            <DropdownMenuLabel>Export video</DropdownMenuLabel>
            {videoFormats.map(renderItem)}
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuLabel>Export audio</DropdownMenuLabel>
        {audioFormats.map(renderItem)}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Export to editor</DropdownMenuLabel>
        {!hasVideo && (
          <EditorFrameRateMenu editorRate={editorRate} onChoose={chooseRate} />
        )}
        {editorFormats.map((option) => (
          <DropdownMenu.Item
            key={option.label}
            className={itemClassName}
            onSelect={() => saveForEditor(option, readTimeline(editorRate))}
          >
            {option.label}
          </DropdownMenu.Item>
        ))}
      </DropdownMenuContent>
    </DropdownMenu.Root>
  );
};

export default ExportMenu;
