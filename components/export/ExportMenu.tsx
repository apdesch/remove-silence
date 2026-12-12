"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, Download } from "lucide-react";
import { useState } from "react";

import type { FC } from "react";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { EditorFrameRate } from "@/lib/export/nle/editorFrameRates";
import type { NleTimeline } from "@/lib/export/nle/toNleTimeline";
import type { SequenceMode } from "@/lib/timeline/buildSequence";
import type { ExportBlock } from "@/lib/timeline/findExportBlock";
import type { EditorOption, FormatOption } from "./exportOptions";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import useScreenSize from "@/components/shell/useScreenSize";
import useShortcuts from "@/components/shortcuts/useShortcuts";
import ButtonTooltip from "@/components/ui/ButtonTooltip";
import DropdownMenuContent from "@/components/ui/DropdownMenuContent";
import DropdownMenuLabel from "@/components/ui/DropdownMenuLabel";
import DropdownMenuSeparator from "@/components/ui/DropdownMenuSeparator";

import EditorFrameRateMenu from "./EditorFrameRateMenu";
import ExportButton from "./ExportButton";
import exportOptions from "./exportOptions";
import ExportProgress from "./ExportProgress";
import ExportSheet from "./ExportSheet";
import useEditorFrameRate from "./useEditorFrameRate";
import useLastExport from "./useLastExport";
import useMediaExport from "./useMediaExport";

// Saves text the page made itself (an editor timeline) as a file.
const downloadText = (fileName: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // The click has started the download; the URL isn't needed after it.
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

const blockReasons: Readonly<Record<ExportBlock, string>> = {
  "nothing-removed": "No silence to remove",
  "nothing-left": "Nothing would be left to export",
};

type ExportMenuProps = {
  mediaId: string;
  hasVideo: boolean;
  mode: SequenceMode;
  kept: readonly FrameRange[];
  // Why exporting is pointless right now; null when it isn't.
  block: ExportBlock | null;
  // Built when chosen, from the timeline as it is then; an audio file goes
  // on the chosen editor rate.
  readTimeline: (editorRate: EditorFrameRate, fades: boolean) => NleTimeline;
};

type LastChoiceProps = {
  label: string;
  isDisabled: boolean;
  onRun: () => void;
};

const saveForEditor = (option: EditorOption, timeline: NleTimeline) => {
  const fileName = `${timeline.name}-cut.${option.extension}`;
  downloadText(fileName, option.write(timeline), "text/plain");
};

const { videoFormats, audioFormats, editorFormats } = exportOptions;

// Wide enough for the longest label ("Export to Final Cut"), so picking
// another format never moves the header's other buttons.
const runClassName = "inline-flex h-8 min-w-44 shrink-0 items-center whitespace-nowrap justify-center gap-1.5 rounded-l-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11 disabled:pointer-events-none disabled:opacity-50";
const splitTriggerClassName = "inline-flex h-8 w-8 items-center justify-center rounded-r-md border-l border-primary-foreground/30 bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11 pointer-coarse:w-11 disabled:pointer-events-none disabled:opacity-50";
const itemClassName = "flex h-8 cursor-default items-center justify-between gap-6 rounded-md px-2 text-sm text-foreground outline-none data-[highlighted]:bg-muted pointer-coarse:h-11";

// The split button's main half: runs the last export again. Phones keep
// the one icon button: the header has no room.
const LastChoiceButton: FC<LastChoiceProps> = ({
  label,
  isDisabled,
  onRun,
}) => (
  <button
    type="button"
    disabled={isDisabled}
    onClick={onRun}
    className={runClassName}
  >
    <Download className="size-4" aria-hidden />
    {label}
  </button>
);

const ExportMenu: FC<ExportMenuProps> = ({
  mediaId,
  hasVideo,
  mode,
  kept,
  block,
  readTimeline,
}) => {
  const isDisabled = block !== null;
  const { state, start, cancel, dismiss } = useMediaExport(mediaId);
  const { editorRate, chooseRate } = useEditorFrameRate();
  const { lastId, remember } = useLastExport();
  const { fadeAudio } = usePlaybackSettings().settings;
  const [isOpen, setIsOpen] = useState(false);
  const screenSize = useScreenSize();
  useShortcuts(({ action }) => {
    const canOpen = state.status === "idle" && !isDisabled;
    if (action !== "openExport" || !canOpen) return false;
    setIsOpen(true);
    return true;
  });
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
  const runFormat = (option: FormatOption) => {
    remember(option.id);
    start({
      format: option.format,
      label: option.label,
      mode,
      kept,
      fades: fadeAudio,
    });
  };
  const runEditor = (option: EditorOption) => {
    remember(option.id);
    saveForEditor(option, readTimeline(editorRate, fadeAudio));
  };
  const videoChoices = hasVideo ? videoFormats : [];
  const lastFormat = [...videoChoices, ...audioFormats].find((option) => {
    return option.id === lastId;
  });
  const lastEditor = editorFormats.find((option) => option.id === lastId);
  const lastLabel = lastFormat?.buttonLabel ?? lastEditor?.buttonLabel;
  // One trigger at a time, so the menu always opens under the button shown.
  const isSplit = lastLabel !== undefined && screenSize !== "phone";
  // A disabled button gets no hover, so the reason sits on its wrapper.
  const disabledTitle = block === null ? undefined : blockReasons[block];
  const runLast = () => {
    if (lastFormat) runFormat(lastFormat);
    if (lastEditor) runEditor(lastEditor);
  };
  if (screenSize === "phone") {
    return (
      <span className="flex" title={disabledTitle}>
        <ExportSheet
          open={isOpen}
          onOpenChange={setIsOpen}
          trigger={<ExportButton disabled={isDisabled} />}
          hasVideo={hasVideo}
          editorRate={editorRate}
          onChooseRate={chooseRate}
          onRunFormat={runFormat}
          onRunEditor={runEditor}
        />
      </span>
    );
  }
  const renderItem = (option: FormatOption) => (
    <DropdownMenu.Item
      key={option.id}
      className={itemClassName}
      onSelect={() => runFormat(option)}
    >
      {option.label}
      <span className="text-xs text-muted-foreground">{option.hint}</span>
    </DropdownMenu.Item>
  );
  return (
    <DropdownMenu.Root open={isOpen} onOpenChange={setIsOpen}>
      {isSplit && (
        <span className="flex" title={disabledTitle}>
          <LastChoiceButton
            label={lastLabel}
            isDisabled={isDisabled}
            onRun={runLast}
          />
          <ButtonTooltip label="More export options">
            <DropdownMenu.Trigger
              aria-label="More export options"
              disabled={isDisabled}
              className={splitTriggerClassName}
            >
              <ChevronDown className="size-4" aria-hidden />
            </DropdownMenu.Trigger>
          </ButtonTooltip>
        </span>
      )}
      {!isSplit && (
        <span className="flex" title={disabledTitle}>
          <DropdownMenu.Trigger asChild>
            <ExportButton disabled={isDisabled} />
          </DropdownMenu.Trigger>
        </span>
      )}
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
            key={option.id}
            className={itemClassName}
            onSelect={() => runEditor(option)}
          >
            {option.label}
            {option.hint && (
              <span className="text-xs text-muted-foreground">
                {option.hint}
              </span>
            )}
          </DropdownMenu.Item>
        ))}
      </DropdownMenuContent>
    </DropdownMenu.Root>
  );
};

export default ExportMenu;
