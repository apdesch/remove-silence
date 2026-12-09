import { ChevronRight } from "lucide-react";

import type { FC } from "react";
import type { FormatOption } from "./exportOptions";

import SheetButton from "@/components/ui/SheetButton";
import SheetHeading from "@/components/ui/SheetHeading";

import exportOptions from "./exportOptions";

type ExportSheetFormatsProps = {
  hasVideo: boolean;
  onRunFormat: (option: FormatOption) => void;
  onEditors: () => void;
};

const chevronClassName = "ml-auto size-4 text-muted-foreground";

type FormatRowsProps = {
  formats: readonly FormatOption[];
  onRunFormat: (option: FormatOption) => void;
};

const FormatRows: FC<FormatRowsProps> = ({ formats, onRunFormat }) => (
  <>
    {formats.map((option) => (
      <SheetButton key={option.id} onPress={() => onRunFormat(option)}>
        <span className="flex flex-col">
          {option.label}
          <span className="text-xs text-muted-foreground">{option.hint}</span>
        </span>
      </SheetButton>
    ))}
  </>
);

// The Export sheet's first page: the media formats, then a row that opens
// the editors in place, like the Settings sheet's Theme row.
const ExportSheetFormats: FC<ExportSheetFormatsProps> = ({
  hasVideo,
  onRunFormat,
  onEditors,
}) => (
  <>
    {hasVideo && (
      <>
        <SheetHeading id="sheet-video">Export video</SheetHeading>
        <FormatRows
          formats={exportOptions.videoFormats}
          onRunFormat={onRunFormat}
        />
        <div className="my-1.5 h-px bg-border" />
      </>
    )}
    <SheetHeading id="sheet-audio">Export audio</SheetHeading>
    <FormatRows
      formats={exportOptions.audioFormats}
      onRunFormat={onRunFormat}
    />
    <div className="my-1.5 h-px bg-border" />
    <SheetButton onPress={onEditors}>
      Export to editor
      <ChevronRight className={chevronClassName} aria-hidden />
    </SheetButton>
  </>
);

export default ExportSheetFormats;
