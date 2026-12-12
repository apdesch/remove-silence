import type { FC } from "react";
import type { EditorFrameRate } from "@/lib/export/nle/editorFrameRates";
import type { EditorOption } from "./exportOptions";

import editorFrameRates from "@/lib/export/nle/editorFrameRates";

import SheetButton from "@/components/ui/SheetButton";
import SheetHeading from "@/components/ui/SheetHeading";
import SheetRow from "@/components/ui/SheetRow";

import exportOptions from "./exportOptions";

type ExportSheetEditorsProps = {
  hasVideo: boolean;
  editorRate: EditorFrameRate;
  onChooseRate: (id: string) => void;
  onRunEditor: (option: EditorOption) => void;
};

// The Export sheet's inner page: the editors, and for an audio file (which
// has no frame rate of its own) the rate its editor timeline uses.
const ExportSheetEditors: FC<ExportSheetEditorsProps> = ({
  hasVideo,
  editorRate,
  onChooseRate,
  onRunEditor,
}) => (
  <>
    {!hasVideo && (
      <>
        <SheetHeading id="sheet-frame-rate">Frame rate</SheetHeading>
        <div role="radiogroup" aria-labelledby="sheet-frame-rate">
          {editorFrameRates.options.map((option) => (
            <SheetRow
              key={option.id}
              role="radio"
              isChecked={editorRate.id === option.id}
              onPress={() => onChooseRate(option.id)}
            >
              {option.label}
            </SheetRow>
          ))}
        </div>
        <div className="my-1.5 h-px bg-border" />
      </>
    )}
    <SheetHeading id="sheet-editors">Editor</SheetHeading>
    {exportOptions.editorFormats.map((option) => (
      <SheetButton key={option.id} onPress={() => onRunEditor(option)}>
        <span className="flex flex-col">
          {option.label}
          {option.hint && (
            <span className="text-xs text-muted-foreground">{option.hint}</span>
          )}
        </span>
      </SheetButton>
    ))}
  </>
);

export default ExportSheetEditors;
