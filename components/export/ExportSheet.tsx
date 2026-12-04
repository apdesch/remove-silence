"use client";

import {  useState } from "react";

import type { FC, ReactNode } from "react";
import type { EditorFrameRate } from "@/lib/export/nle/editorFrameRates";
import type { EditorOption, FormatOption } from "./exportOptions";

import BottomSheet from "@/components/ui/BottomSheet";
import SheetHeader from "@/components/ui/SheetHeader";

import ExportSheetEditors from "./ExportSheetEditors";
import ExportSheetFormats from "./ExportSheetFormats";

type ExportSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  hasVideo: boolean;
  editorRate: EditorFrameRate;
  onChooseRate: (id: string) => void;
  onRunFormat: (option: FormatOption) => void;
  onRunEditor: (option: EditorOption) => void;
};

// Export on a phone (DESIGN_SPEC §4): the menu's formats in a bottom sheet;
// Export to editor opens its list in place, since the whole menu is too
// long for one screen. Choosing a format closes the sheet and starts it.
const ExportSheet: FC<ExportSheetProps> = (props) => {
  const { onOpenChange, onRunFormat, onRunEditor } = props;
  const [isEditorPage, setIsEditorPage] = useState(false);
  const changeOpen = (open: boolean) => {
    onOpenChange(open);
    setIsEditorPage(false);
  };
  const runFormat = (option: FormatOption) => {
    changeOpen(false);
    onRunFormat(option);
  };
  const runEditor = (option: EditorOption) => {
    changeOpen(false);
    onRunEditor(option);
  };
  return (
    <BottomSheet
      open={props.open}
      onOpenChange={changeOpen}
      trigger={props.trigger}
    >
      <SheetHeader
        title={isEditorPage ? "Export to editor" : "Export"}
        closeLabel="Close export"
        onBack={isEditorPage ? () => setIsEditorPage(false) : undefined}
      />
      <div className="min-h-0 overflow-y-auto pb-1">
        {!isEditorPage && (
          <ExportSheetFormats
            hasVideo={props.hasVideo}
            onRunFormat={runFormat}
            onEditors={() => setIsEditorPage(true)}
          />
        )}
        {isEditorPage && (
          <ExportSheetEditors
            hasVideo={props.hasVideo}
            editorRate={props.editorRate}
            onChooseRate={props.onChooseRate}
            onRunEditor={runEditor}
          />
        )}
      </div>
    </BottomSheet>
  );
};

export default ExportSheet;
